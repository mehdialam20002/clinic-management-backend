const { app, request, registerPatient, registerDoctor, uniq, auth } = require('./helpers');

describe('Authentication', () => {
  test('registers a patient successfully', async () => {
    const { res } = await registerPatient();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('PATIENT');
    expect(res.body.data.token).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toMatch(/password/);
  });
  test('registers a doctor successfully with specialization', async () => {
    const { res } = await registerDoctor();
    expect(res.status).toBe(201);
    expect(res.body.data.user.specialization).toBe('Cardiology');
  });
  test('rejects doctor registration without specialization', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Dr NoSpec', email: uniq('d'), password: 'password123', role: 'DOCTOR' });
    expect(res.status).toBe(400);
  });
  test('rejects duplicate email', async () => {
    const email = uniq('dup');
    await registerPatient({ email });
    const { res } = await registerPatient({ email });
    expect(res.status).toBe(409);
  });
  test('rejects invalid role', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Admin X', email: uniq('a'), password: 'password123', role: 'ADMIN' });
    expect(res.status).toBe(400);
  });
  test('rejects short password and invalid email', async () => {
    const res = await request(app).post('/api/auth/register')
      .send({ name: 'Bad', email: 'not-an-email', password: '123', role: 'PATIENT' });
    expect(res.status).toBe(400);
  });
  test('logs in successfully', async () => {
    const { body } = await registerPatient();
    const res = await request(app).post('/api/auth/login').send({ email: body.email, password: body.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });
  test('rejects invalid login credentials with generic message', async () => {
    const { body } = await registerPatient();
    const res = await request(app).post('/api/auth/login').send({ email: body.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.message).toMatch(/invalid email or password/i);
    const res2 = await request(app).post('/api/auth/login').send({ email: uniq('ghost'), password: 'password123' });
    expect(res2.status).toBe(401);
    expect(res2.body.message).toBe(res.body.message);
  });
  test('rejects unauthenticated protected requests', async () => {
    const res = await request(app).get('/api/appointments');
    expect(res.status).toBe(401);
  });
});
