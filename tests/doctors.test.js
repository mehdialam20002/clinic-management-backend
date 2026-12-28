const { app, request, registerPatient, registerDoctor, auth } = require('./helpers');

describe('Doctors', () => {
  test('searches doctors by specialization', async () => {
    const spec = 'Neuro' + Date.now();
    await registerDoctor({ specialization: spec });
    const { token } = await registerPatient();
    const res = await request(app).get(`/api/doctors?specialization=${spec}`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.doctors.length).toBe(1);
    expect(res.body.data.doctors[0].specialization).toBe(spec);
    expect(res.body.data.doctors[0].name).toBeTruthy();
  });
  test('supports pagination', async () => {
    const spec = 'Ortho' + Date.now();
    for (let i = 0; i < 3; i++) await registerDoctor({ specialization: spec });
    const { token } = await registerPatient();
    const res = await request(app).get(`/api/doctors?specialization=${spec}&page=1&limit=2`).set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.doctors.length).toBe(2);
    expect(res.body.data.pagination.total).toBe(3);
    expect(res.body.data.pagination.totalPages).toBe(2);
  });
  test('rejects invalid search parameters', async () => {
    const { token } = await registerPatient();
    const res = await request(app).get('/api/doctors?page=-1').set(auth(token));
    expect(res.status).toBe(400);
    const res2 = await request(app).get('/api/doctors?limit=1000').set(auth(token));
    expect(res2.status).toBe(400);
  });
  test('does not expose sensitive information', async () => {
    await registerDoctor();
    const { token } = await registerPatient();
    const res = await request(app).get('/api/doctors').set(auth(token));
    expect(JSON.stringify(res.body)).not.toMatch(/password/);
  });
});
