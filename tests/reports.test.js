const fs = require('fs');
const path = require('path');
const { app, request, registerPatient, registerDoctor, auth } = require('./helpers');

const PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1), Buffer.from([0xff, 0xd9])]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100, 2)]);

function upload(token, { title = 'Blood Report', buffer = PDF, filename = 'report.pdf', type = 'application/pdf' } = {}) {
  const req = request(app).post('/api/reports').set(auth(token));
  if (title !== null) req.field('title', title);
  if (buffer) req.attach('report', buffer, { filename, contentType: type });
  return req;
}

describe('Medical reports', () => {
  test.each([
    ['PDF', PDF, 'r.pdf', 'application/pdf'],
    ['JPG', JPG, 'r.jpg', 'image/jpeg'],
    ['JPEG', JPG, 'r.jpeg', 'image/jpeg'],
    ['PNG', PNG, 'r.png', 'image/png'],
  ])('uploads %s successfully', async (_name, buffer, filename, type) => {
    const { token } = await registerPatient();
    const res = await upload(token, { buffer, filename, type });
    expect(res.status).toBe(201);
    expect(res.body.data.title).toBe('Blood Report');
    expect(JSON.stringify(res.body)).not.toMatch(/uploads|file_path/);
  });
  test('rejects unsupported file formats', async () => {
    const { token } = await registerPatient();
    const res = await upload(token, { buffer: Buffer.from('hello'), filename: 'r.txt', type: 'text/plain' });
    expect(res.status).toBe(400);
  });
  test('rejects fake extension / invalid signature', async () => {
    const { token } = await registerPatient();
    const fake = await upload(token, { buffer: Buffer.from('not a pdf at all'), filename: 'r.pdf', type: 'application/pdf' });
    expect(fake.status).toBe(400);
    const mismatch = await upload(token, { buffer: PNG, filename: 'r.pdf', type: 'application/pdf' });
    expect(mismatch.status).toBe(400);
  });
  test('rejects files larger than 5 MB with 413', async () => {
    const { token } = await registerPatient();
    const big = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(5 * 1024 * 1024 + 1024, 65)]);
    const res = await upload(token, { buffer: big });
    expect(res.status).toBe(413);
  });
  test('rejects missing title and missing file', async () => {
    const { token } = await registerPatient();
    expect((await upload(token, { title: null })).status).toBe(400);
    expect((await upload(token, { buffer: null })).status).toBe(400);
  });
  test('rejects multiple files in one request', async () => {
    const { token } = await registerPatient();
    const res = await request(app).post('/api/reports').set(auth(token)).field('title', 'Two')
      .attach('report', PDF, { filename: 'a.pdf', contentType: 'application/pdf' })
      .attach('report', PDF, { filename: 'b.pdf', contentType: 'application/pdf' });
    expect(res.status).toBe(400);
  });
  test('lists only own reports', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient();
    await upload(p1.token);
    const res = await request(app).get('/api/reports').set(auth(p2.token));
    expect(res.body.data.reports.length).toBe(0);
    const own = await request(app).get('/api/reports').set(auth(p1.token));
    expect(own.body.data.reports.length).toBe(1);
  });
  test('downloads authorized report; rejects unauthorized download', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient();
    const id = (await upload(p1.token)).body.data.id;
    const ok = await request(app).get(`/api/reports/${id}/download`).set(auth(p1.token));
    expect(ok.status).toBe(200);
    expect(ok.headers['content-type']).toMatch(/application\/pdf/);
    const denied = await request(app).get(`/api/reports/${id}/download`).set(auth(p2.token));
    expect(denied.status).toBe(403);
  });
  test('deletes authorized report and stored file; rejects deleting another patient report', async () => {
    const p1 = await registerPatient(); const p2 = await registerPatient();
    const id = (await upload(p1.token)).body.data.id;
    expect((await request(app).delete(`/api/reports/${id}`).set(auth(p2.token))).status).toBe(403);
    const dir = process.env.UPLOAD_DIR;
    const before = fs.readdirSync(dir).length;
    const res = await request(app).delete(`/api/reports/${id}`).set(auth(p1.token));
    expect(res.status).toBe(200);
    expect(fs.readdirSync(dir).length).toBe(before - 1);
    expect((await request(app).get(`/api/reports/${id}/download`).set(auth(p1.token))).status).toBe(404);
  });
  test('doctor cannot upload or list reports', async () => {
    const d = await registerDoctor();
    expect((await upload(d.token)).status).toBe(403);
    expect((await request(app).get('/api/reports').set(auth(d.token))).status).toBe(403);
  });
});
