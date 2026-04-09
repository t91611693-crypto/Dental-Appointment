const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'appointments.json');

app.use(express.json());
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});
app.use(express.static(__dirname));

async function readAppointments() {
  try {
    const content = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(content || '[]');
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    console.error('Failed to read appointments:', err);
    return [];
  }
}

async function saveAppointments(appointments) {
  await fs.writeFile(DATA_FILE, JSON.stringify(appointments, null, 2), 'utf8');
}

app.post('/api/appointments', async (req, res) => {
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

  try {
    const appointments = await readAppointments();
    appointments.push(appointment);
    await saveAppointments(appointments);
    return res.status(201).json({ success: true, appointment });
  } catch (err) {
    console.error('Error saving appointment:', err);
    return res.status(500).json({ error: 'Failed to save appointment.' });
  }
});

app.get('/api/appointments', async (req, res) => {
  try {
    const appointments = await readAppointments();
    return res.json(appointments);
  } catch (err) {
    console.error('Error reading appointments:', err);
    return res.status(500).json({ error: 'Failed to read appointments.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log('POST appointments to /api/appointments');
});
