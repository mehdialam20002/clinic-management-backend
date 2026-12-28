const { query } = require('../config/database');

async function getProfile(patientId) {
  const rows = await query(
    `SELECT u.id AS patient_id, u.name, u.email, pp.date_of_birth, pp.blood_group, pp.allergies,
            pp.created_at, pp.updated_at
     FROM users u JOIN patient_profiles pp ON pp.user_id = u.id
     WHERE u.id = ? AND u.role = 'PATIENT'`, [patientId]);
  return rows[0] || null;
}
async function updateProfile(patientId, { date_of_birth, blood_group, allergies }) {
  await query(
    `UPDATE patient_profiles SET
       date_of_birth = COALESCE(?, date_of_birth),
       blood_group = COALESCE(?, blood_group),
       allergies = COALESCE(?, allergies)
     WHERE user_id = ?`,
    [date_of_birth ?? null, blood_group ?? null, allergies ?? null, patientId]
  );
  return getProfile(patientId);
}
async function doctorHasEligibleAppointment(doctorId, patientId) {
  const rows = await query(
    `SELECT id FROM appointments WHERE doctor_id = ? AND patient_id = ?
     AND status IN ('ACCEPTED','COMPLETED') LIMIT 1`, [doctorId, patientId]);
  return rows.length > 0;
}
module.exports = { getProfile, updateProfile, doctorHasEligibleAppointment };
