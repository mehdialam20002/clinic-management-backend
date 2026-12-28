const { app, request, registerPatient, registerDoctor, createAppointment, futureDate, auth } = require('./helpers');
const { sentEmails, setTransporterForTests } = require('../src/config/mail');

describe('Appointments', () => {
  test('patient creates appointment with REQUESTED status', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const res = await createAppointment(p.token, d.user.id);
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('REQUESTED');
    expect(res.body.data.doctor_id).toBe(d.user.id);
  });
  test('patient cannot directly set appointment status (mass assignment)', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const res = await createAppointment(p.token, d.user.id, { status: 'COMPLETED' });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('REQUESTED');
  });
  test('doctor sees only assigned, patient sees only own appointments', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient();
    const d1 = await registerDoctor(); const d2 = await registerDoctor();
    await createAppointment(p1.token, d1.user.id);
    const dList = await request(app).get('/api/appointments').set(auth(d2.token));
    expect(dList.body.data.appointments.length).toBe(0);
    const pList = await request(app).get('/api/appointments').set(auth(p2.token));
    expect(pList.body.data.appointments.length).toBe(0);
    const d1List = await request(app).get('/api/appointments?status=REQUESTED').set(auth(d1.token));
    expect(d1List.body.data.appointments.length).toBe(1);
  });
  test('assigned doctor accepts; invalid repeat transition rejected', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    const res = await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(d.token));
    expect(res.status).toBe(200); expect(res.body.data.status).toBe('ACCEPTED');
    const again = await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(d.token));
    expect(again.status).toBe(409);
    const rejectAfter = await request(app).patch(`/api/appointments/${appt.id}/reject`).set(auth(d.token));
    expect(rejectAfter.status).toBe(409);
  });
  test('assigned doctor rejects', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    const res = await request(app).patch(`/api/appointments/${appt.id}/reject`).set(auth(d.token));
    expect(res.body.data.status).toBe('REJECTED');
  });
  test('unassigned doctor cannot accept or reject', async () => {
    const p = await registerPatient(); const d = await registerDoctor(); const other = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    expect((await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(other.token))).status).toBe(403);
    expect((await request(app).patch(`/api/appointments/${appt.id}/reject`).set(auth(other.token))).status).toBe(403);
  });
  test('patient cannot accept or reject', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    expect((await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(p.token))).status).toBe(403);
  });
  test('doctor cannot create appointment; patient cannot be doctor_id', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const res = await request(app).post('/api/appointments').set(auth(d.token))
      .send({ doctor_id: d.user.id, appointment_date: futureDate(), reason: 'x ray' });
    expect(res.status).toBe(403);
    const res2 = await createAppointment(p.token, p.user.id);
    expect(res2.status).toBe(404);
  });
  test('invalid doctor ID and invalid/past dates rejected', async () => {
    const p = await registerPatient();
    expect((await createAppointment(p.token, 99999999)).status).toBe(404);
    const d = await registerDoctor();
    const past = await createAppointment(p.token, d.user.id, { appointment_date: '2020-01-01T10:00:00.000Z' });
    expect(past.status).toBe(400);
    const bad = await createAppointment(p.token, d.user.id, { appointment_date: 'not-a-date' });
    expect(bad.status).toBe(400);
  });
  test('completion blocked without notes, succeeds after notes', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(d.token));
    const blocked = await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(d.token));
    expect(blocked.status).toBe(422);
    await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'All good' });
    const done = await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(d.token));
    expect(done.status).toBe(200); expect(done.body.data.status).toBe('COMPLETED');
  });
});

describe('Email notifications', () => {
  beforeEach(() => { sentEmails.length = 0; });
  test('new appointment triggers doctor notification', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    await createAppointment(p.token, d.user.id);
    expect(sentEmails.some((e) => e.to === d.body.email)).toBe(true);
  });
  test('acceptance and rejection trigger patient notifications', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const a1 = (await createAppointment(p.token, d.user.id)).body.data;
    sentEmails.length = 0;
    await request(app).patch(`/api/appointments/${a1.id}/accept`).set(auth(d.token));
    expect(sentEmails.some((e) => e.to === p.body.email && /accepted/i.test(e.subject))).toBe(true);
    const a2 = (await createAppointment(p.token, d.user.id)).body.data;
    sentEmails.length = 0;
    await request(app).patch(`/api/appointments/${a2.id}/reject`).set(auth(d.token));
    expect(sentEmails.some((e) => e.to === p.body.email && /rejected/i.test(e.subject))).toBe(true);
  });
  test('email failure does not undo appointment creation or status update', async () => {
    setTransporterForTests({ sendMail: async () => { throw new Error('SMTP down'); } });
    try {
      const p = await registerPatient(); const d = await registerDoctor();
      const res = await createAppointment(p.token, d.user.id);
      expect(res.status).toBe(201);
      const accept = await request(app).patch(`/api/appointments/${res.body.data.id}/accept`).set(auth(d.token));
      expect(accept.status).toBe(200);
      expect(accept.body.data.status).toBe('ACCEPTED');
    } finally {
      setTransporterForTests(null);
    }
  });
});
