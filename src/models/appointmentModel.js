const { query } = require('../config/database');

const SELECT = `SELECT a.id, a.patient_id, a.doctor_id, a.appointment_date, a.reason, a.status,
  a.created_at, a.updated_at, pu.name AS patient_name, du.name AS doctor_name, dp.specialization
  FROM appointments a
  JOIN users pu ON pu.id = a.patient_id
  JOIN users du ON du.id = a.doctor_id
  LEFT JOIN doctor_profiles dp ON dp.user_id = a.doctor_id`;

async function create({ patientId, doctorId, appointmentDate, reason }) {
  const result = await query(
    `INSERT INTO appointments (patient_id, doctor_id, appointment_date, reason, status)
     VALUES (?, ?, ?, ?, 'REQUESTED')`, [patientId, doctorId, appointmentDate, reason]);
  return findById(result.insertId);
}
async function findById(id) {
  const rows = await query(`${SELECT} WHERE a.id = ?`, [id]);
  return rows[0] || null;
}
async function listForUser({ userId, role, status, limit, offset }) {
  const ownerColumn = role === 'DOCTOR' ? 'a.doctor_id' : 'a.patient_id';
  const params = [userId];
  let where = `WHERE ${ownerColumn} = ?`;
  if (status) { where += ' AND a.status = ?'; params.push(status); }
  const rows = await query(`${SELECT} ${where} ORDER BY a.id DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params);
  const countRows = await query(`SELECT COUNT(*) AS total FROM appointments a ${where}`, params);
  return { rows, total: countRows[0].total };
}
// Conditional update prevents race conditions / invalid transitions.
async function transition({ id, doctorId, fromStatus, toStatus }) {
  const result = await query(
    'UPDATE appointments SET status = ? WHERE id = ? AND doctor_id = ? AND status = ?',
    [toStatus, id, doctorId, fromStatus]);
  return result.affectedRows;
}
async function countNotes(appointmentId) {
  const rows = await query('SELECT COUNT(*) AS total FROM doctor_notes WHERE appointment_id = ?', [appointmentId]);
  return rows[0].total;
}
module.exports = { create, findById, listForUser, transition, countNotes };
