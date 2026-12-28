const request = require('supertest');
const app = require('../src/app');
let counter = 0;
const uniq = (p) => `${p}.${Date.now()}.${++counter}@example.com`;
async function registerPatient(overrides = {}) {
  const body = { name: 'Test Patient', email: uniq('patient'), password: 'password123', role: 'PATIENT', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return { res, body, token: res.body.data && res.body.data.token, user: res.body.data && res.body.data.user };
}
async function registerDoctor(overrides = {}) {
  const body = { name: 'Dr Test', email: uniq('doctor'), password: 'password123', role: 'DOCTOR', specialization: 'Cardiology', ...overrides };
  const res = await request(app).post('/api/auth/register').send(body);
  return { res, body, token: res.body.data && res.body.data.token, user: res.body.data && res.body.data.user };
}
const futureDate = () => new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
async function createAppointment(patientToken, doctorId, overrides = {}) {
  return request(app).post('/api/appointments')
    .set('Authorization', `Bearer ${patientToken}`)
    .send({ doctor_id: doctorId, appointment_date: futureDate(), reason: 'General checkup', ...overrides });
}
const auth = (token) => ({ Authorization: `Bearer ${token}` });
module.exports = { app, request, uniq, registerPatient, registerDoctor, futureDate, createAppointment, auth };
