const fs = require('fs').promises;
const path = require('path');

const ROOT_FILE = path.join(process.cwd(), 'appointments.json');
const TMP_FILE = '/tmp/appointments.json';

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readAppointments() {
  if (await fileExists(TMP_FILE)) {
    const content = await fs.readFile(TMP_FILE, 'utf8');
    return JSON.parse(content || '[]');
  }

  if (await fileExists(ROOT_FILE)) {
    const content = await fs.readFile(ROOT_FILE, 'utf8');
    return JSON.parse(content || '[]');
  }

  return [];
}

async function saveAppointments(appointments) {
  await fs.writeFile(TMP_FILE, JSON.stringify(appointments, null, 2), 'utf8');
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.status(200).send('OK');
  }

  try {
    if (req.method === 'GET') {
      const appointments = await readAppointments();
      return res.status(200).json(appointments);
    }

    if (req.method === 'POST') {
      const { firstName, lastName, phone, email, service, preferredDate, preferredTime, notes } = req.body;
      if (!firstName || !phone || !service || !preferredDate) {
        return res.status(400).json({ error: 'Missing required appointment field.' });
      }

      const appointment = {
        id: `appt-${Date.now()}`,
        firstName,
        lastName: lastName || '',
        phone,
        email: email || '',
        service,
        preferredDate,
        preferredTime: preferredTime || 'Any',
        notes: notes || '',
        requestedAt: new Date().toISOString()
      };

      const appointments = await readAppointments();
      appointments.push(appointment);
      await saveAppointments(appointments);
      return res.status(201).json({ success: true, appointment });
    }

    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    console.error('API error:', error);
    return res.status(500).json({ error: 'Unable to process request.' });
  }
};
