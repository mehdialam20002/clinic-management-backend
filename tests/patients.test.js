const { app, request, registerPatient, registerDoctor, createAppointment, auth } = require('./helpers');

describe('Patient profiles', () => {
  test('patient views own profile', async () => {
    const { token, user } = await registerPatient();
    const res = await request(app).get('/api/patients/me/profile').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.patient_id).toBe(user.id);
  });
  test('patient updates own profile', async () => {
    const { token } = await registerPatient();
    const res = await request(app).put('/api/patients/me/profile').set(auth(token))
      .send({ date_of_birth: '1995-04-12', blood_group: 'O+', allergies: 'Penicillin' });
    expect(res.status).toBe(200);
    expect(res.body.data.blood_group).toBe('O+');
    expect(res.body.data.date_of_birth).toBe('1995-04-12');
  });
  test('rejects invalid blood group and future DOB', async () => {
    const { token } = await registerPatient();
    expect((await request(app).put('/api/patients/me/profile').set(auth(token)).send({ blood_group: 'X+' })).status).toBe(400);
    expect((await request(app).put('/api/patients/me/profile').set(auth(token)).send({ date_of_birth: '2999-01-01' })).status).toBe(400);
  });
  test('patient cannot update another patient profile (no such route / role guard)', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient();
    // PUT /:patientId/profile does not exist; doctor-view route is DOCTOR-only
    const res = await request(app).get(`/api/patients/${p2.user.id}/profile`).set(auth(p1.token));
    expect(res.status).toBe(403);
    const res2 = await request(app).put(`/api/patients/${p2.user.id}/profile`).set(auth(p1.token)).send({ blood_group: 'A+' });
    expect(res2.status).toBe(404);
  });
  test('doctor cannot access profile without eligible appointment', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const res = await request(app).get(`/api/patients/${p.user.id}/profile`).set(auth(d.token));
    expect(res.status).toBe(403);
  });
  test('doctor cannot access with REQUESTED, can with ACCEPTED and COMPLETED', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    expect((await request(app).get(`/api/patients/${p.user.id}/profile`).set(auth(d.token))).status).toBe(403);
    await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(d.token));
    expect((await request(app).get(`/api/patients/${p.user.id}/profile`).set(auth(d.token))).status).toBe(200);
    await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'Seen' });
    await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(d.token));
    expect((await request(app).get(`/api/patients/${p.user.id}/profile`).set(auth(d.token))).status).toBe(200);
  });
  test('doctor cannot access profile with REJECTED appointment', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    await request(app).patch(`/api/appointments/${appt.id}/reject`).set(auth(d.token));
    expect((await request(app).get(`/api/patients/${p.user.id}/profile`).set(auth(d.token))).status).toBe(403);
  });
});
