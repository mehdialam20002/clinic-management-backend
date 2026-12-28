const { query, pool } = require('../config/database');

async function findByEmail(email) {
  const rows = await query('SELECT * FROM users WHERE email = ?', [email]);
  return rows[0] || null;
}
async function findById(id) {
  const rows = await query('SELECT id, name, email, role, created_at, updated_at FROM users WHERE id = ?', [id]);
  return rows[0] || null;
}
async function createUserWithProfile({ name, email, passwordHash, role, specialization }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.execute(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, role]
    );
    const userId = result.insertId;
    if (role === 'DOCTOR') {
      await conn.execute('INSERT INTO doctor_profiles (user_id, specialization) VALUES (?, ?)', [userId, specialization]);
    } else {
      await conn.execute('INSERT INTO patient_profiles (user_id) VALUES (?)', [userId]);
    }
    await conn.commit();
    return userId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
async function searchDoctors({ specialization, limit, offset }) {
  const where = specialization ? 'WHERE dp.specialization LIKE ?' : '';
  const params = specialization ? [`%${specialization}%`] : [];
  const rows = await query(
    `SELECT u.id, u.name, u.email, dp.specialization, u.created_at
     FROM users u JOIN doctor_profiles dp ON dp.user_id = u.id
     ${where} ORDER BY u.id ASC LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(
    `SELECT COUNT(*) AS total FROM users u JOIN doctor_profiles dp ON dp.user_id = u.id ${where}`,
    params
  );
  return { rows, total: countRows[0].total };
}
async function findDoctorById(id) {
  const rows = await query(
    `SELECT u.id, u.name, u.email, dp.specialization FROM users u
     JOIN doctor_profiles dp ON dp.user_id = u.id WHERE u.id = ? AND u.role = 'DOCTOR'`, [id]);
  return rows[0] || null;
}
module.exports = { findByEmail, findById, createUserWithProfile, searchDoctors, findDoctorById };
