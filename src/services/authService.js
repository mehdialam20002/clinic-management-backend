const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const ApiError = require('../utils/ApiError');
const userModel = require('../models/userModel');

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET || 'dev-secret-change-me',
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}
function safeUser(user, specialization) {
  const out = { id: user.id, name: user.name, email: user.email, role: user.role };
  if (specialization) out.specialization = specialization;
  return out;
}
async function register({ name, email, password, role, specialization }) {
  const existing = await userModel.findByEmail(email);
  if (existing) throw new ApiError(409, 'Email is already registered');
  const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_ROUNDS || 10));
  let userId;
  try {
    userId = await userModel.createUserWithProfile({ name, email, passwordHash, role, specialization });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'Email is already registered');
    throw err;
  }
  const user = { id: userId, name, email, role };
  return { user: safeUser(user, specialization), token: signToken(user) };
}
async function login({ email, password }) {
  const user = await userModel.findByEmail(email);
  // Generic error: do not reveal whether the email exists.
  if (!user) throw new ApiError(401, 'Invalid email or password');
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new ApiError(401, 'Invalid email or password');
  let specialization;
  if (user.role === 'DOCTOR') {
    const doctor = await userModel.findDoctorById(user.id);
    specialization = doctor && doctor.specialization;
  }
  return { user: safeUser(user, specialization), token: signToken(user) };
}
module.exports = { register, login };
