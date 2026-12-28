const { query } = require('../config/database');

async function create(data) {
  const result = await query(
    `INSERT INTO medical_reports (patient_id, title, original_filename, stored_filename, file_path, mime_type, file_size)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [data.patientId, data.title, data.originalFilename, data.storedFilename, data.filePath, data.mimeType, data.fileSize]);
  return findById(result.insertId);
}
async function findById(id) {
  const rows = await query('SELECT * FROM medical_reports WHERE id = ?', [id]);
  return rows[0] || null;
}
async function listForPatient(patientId, { limit, offset }) {
  const rows = await query(
    `SELECT * FROM medical_reports WHERE patient_id = ? ORDER BY id DESC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    [patientId]);
  const countRows = await query('SELECT COUNT(*) AS total FROM medical_reports WHERE patient_id = ?', [patientId]);
  return { rows, total: countRows[0].total };
}
async function deleteById(id) {
  const result = await query('DELETE FROM medical_reports WHERE id = ?', [id]);
  return result.affectedRows;
}
module.exports = { create, findById, listForPatient, deleteById };
