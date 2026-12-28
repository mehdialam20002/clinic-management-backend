const { query } = require('../config/database');

async function create({ appointmentId, doctorId, patientId, note }) {
  const result = await query(
    'INSERT INTO doctor_notes (appointment_id, doctor_id, patient_id, note) VALUES (?, ?, ?, ?)',
    [appointmentId, doctorId, patientId, note]);
  const rows = await query('SELECT * FROM doctor_notes WHERE id = ?', [result.insertId]);
  return rows[0];
}
async function listForAppointment(appointmentId) {
  return query('SELECT * FROM doctor_notes WHERE appointment_id = ? ORDER BY id ASC', [appointmentId]);
}
module.exports = { create, listForAppointment };
