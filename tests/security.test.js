const jwt = require('jsonwebtoken');
const { app, request, registerPatient, registerDoctor, createAppointment, auth } = require('./helpers');

describe('Security', () => {
  test('rejects missing authorization header', async () => {
    expect((await request(app).get('/api/doctors')).status).toBe(401);
  });
  test('rejects invalid JWT', async () => {
    const res = await request(app).get('/api/doctors').set({ Authorization: 'Bearer not-a-token' });
    expect(res.status).toBe(401);
  });
  test('rejects expired JWT', async () => {
    const p = await registerPatient();
    const expired = jwt.sign({ sub: p.user.id, role: 'PATIENT' }, process.env.JWT_SECRET, { expiresIn: '-1s' });
    expect((await request(app).get('/api/doctors').set(auth(expired))).status).toBe(401);
  });
  test('role escalation: patient token cannot use doctor endpoints', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    expect((await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(p.token))).status).toBe(403);
    // forged role claim with wrong secret is rejected
    const forged = jwt.sign({ sub: p.user.id, role: 'DOCTOR' }, 'wrong-secret');
    expect((await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(forged))).status).toBe(401);
  });
  test('IDOR: manipulated IDs do not grant access', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p1.token, d.user.id)).body.data;
    expect((await request(app).get(`/api/appointments/${appt.id}/notes`).set(auth(p2.token))).status).toBe(403);
    expect((await request(app).get('/api/reports/99999999/download').set(auth(p2.token))).status).toBe(404);
  });
  test('SQL injection attempts are neutralised', async () => {
    const { token } = await registerPatient();
    const res = await request(app).get(`/api/doctors?specialization=${encodeURIComponent("' OR '1'='1")}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.doctors.length).toBe(0);
    const login = await request(app).post('/api/auth/login')
      .send({ email: "x@example.com' OR '1'='1", password: 'whatever123' });
    expect([400, 401]).toContain(login.status);
  });
  test('mass assignment: extra fields ignored on register/profile', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Mass Assign', email: `mass.${Date.now()}@example.com`, password: 'password123',
      role: 'PATIENT', id: 1, is_admin: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user.id).not.toBe(1);
    expect(res.body.data.user.is_admin).toBeUndefined();
  });
  test('unauthorized file access blocked without token', async () => {
    expect((await request(app).get('/api/reports/1/download')).status).toBe(401);
  });
  test('swagger UI loads and health endpoint works', async () => {
    expect((await request(app).get('/health')).status).toBe(200);
    const docs = await request(app).get('/api-docs/');
    expect(docs.status).toBe(200);
    expect(docs.text).toMatch(/swagger/i);
  });
});
