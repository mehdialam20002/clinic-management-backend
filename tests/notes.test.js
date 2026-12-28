const { app, request, registerPatient, registerDoctor, createAppointment, auth } = require('./helpers');

async function acceptedAppointment() {
  const p = await registerPatient(); const d = await registerDoctor();
  const appt = (await createAppointment(p.token, d.user.id)).body.data;
  await request(app).patch(`/api/appointments/${appt.id}/accept`).set(auth(d.token));
  return { p, d, appt };
}

describe('Doctor notes', () => {
  test('assigned doctor adds notes; patient and doctor read them', async () => {
    const { p, d, appt } = await acceptedAppointment();
    const res = await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'BP normal' });
    expect(res.status).toBe(201);
    const patientView = await request(app).get(`/api/appointments/${appt.id}/notes`).set(auth(p.token));
    expect(patientView.body.data.length).toBe(1);
    expect(patientView.body.data[0].note).toBe('BP normal');
    const doctorView = await request(app).get(`/api/appointments/${appt.id}/notes`).set(auth(d.token));
    expect(doctorView.body.data.length).toBe(1);
  });
  test('unassigned doctor cannot add or read notes', async () => {
    const { appt } = await acceptedAppointment();
    const other = await registerDoctor();
    expect((await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(other.token)).send({ note: 'x' })).status).toBe(403);
    expect((await request(app).get(`/api/appointments/${appt.id}/notes`).set(auth(other.token))).status).toBe(403);
  });
  test('patient cannot add notes', async () => {
    const { p, appt } = await acceptedAppointment();
    expect((await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(p.token)).send({ note: 'self' })).status).toBe(403);
  });
  test('other patient cannot read notes (IDOR)', async () => {
    const { appt } = await acceptedAppointment();
    const stranger = await registerPatient();
    expect((await request(app).get(`/api/appointments/${appt.id}/notes`).set(auth(stranger.token))).status).toBe(403);
  });
  test('notes blocked on REQUESTED appointment', async () => {
    const p = await registerPatient(); const d = await registerDoctor();
    const appt = (await createAppointment(p.token, d.user.id)).body.data;
    expect((await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'early' })).status).toBe(409);
  });
  test('patient cannot edit or delete notes (no endpoints)', async () => {
    const { p, d, appt } = await acceptedAppointment();
    const note = (await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'n' })).body.data;
    expect((await request(app).put(`/api/appointments/${appt.id}/notes/${note.id}`).set(auth(p.token)).send({ note: 'edit' })).status).toBe(404);
    expect((await request(app).delete(`/api/appointments/${appt.id}/notes/${note.id}`).set(auth(p.token))).status).toBe(404);
  });
  test('completion blocked without notes, succeeds after (notes rule)', async () => {
    const { d, appt } = await acceptedAppointment();
    expect((await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(d.token))).status).toBe(422);
    await request(app).post(`/api/appointments/${appt.id}/notes`).set(auth(d.token)).send({ note: 'done' });
    expect((await request(app).patch(`/api/appointments/${appt.id}/complete`).set(auth(d.token))).status).toBe(200);
  });
});
