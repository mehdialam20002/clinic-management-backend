const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const reportModel = require('../models/reportModel');

function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads', 'reports'));
}

// Validate actual file signature, not only extension/MIME.
function detectType(buffer) {
  if (buffer.length >= 4 && buffer.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}
const EXT_BY_TYPE = { pdf: '.pdf', jpg: '.jpg', png: '.png' };
const MIME_BY_TYPE = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' };

function publicReport(r) {
  return {
    id: r.id, patient_id: r.patient_id, title: r.title,
    original_filename: r.original_filename, mime_type: r.mime_type,
    file_size: r.file_size, created_at: r.created_at,
  };
}

async function uploadReport(patient, title, file) {
  if (!title || !String(title).trim()) throw new ApiError(400, 'Report title is required');
  if (!file) throw new ApiError(400, 'Report file is required (field name: report)');
  const type = detectType(file.buffer);
  if (!type) throw new ApiError(400, 'Invalid file content. Allowed: PDF, JPG, JPEG, PNG');
  const ext = (file.originalname.match(/\.[^.]+$/) || [''])[0].toLowerCase();
  const expectedExts = type === 'jpg' ? ['.jpg', '.jpeg'] : [EXT_BY_TYPE[type]];
  if (!expectedExts.includes(ext)) {
    throw new ApiError(400, 'File extension does not match file content');
  }
  const storedFilename = `${Date.now()}-${crypto.randomUUID()}${EXT_BY_TYPE[type]}`;
  const dir = uploadDir();
  await fs.promises.mkdir(dir, { recursive: true });
  const absolutePath = path.join(dir, storedFilename);
  await fs.promises.writeFile(absolutePath, file.buffer);
  try {
    const report = await reportModel.create({
      patientId: patient.id, title: String(title).trim(),
      originalFilename: path.basename(file.originalname),
      storedFilename, filePath: storedFilename, // relative only; never expose absolute paths
      mimeType: MIME_BY_TYPE[type], fileSize: file.size,
    });
    return publicReport(report);
  } catch (err) {
    await fs.promises.unlink(absolutePath).catch(() => {});
    throw err;
  }
}

async function listReports(patient, paging) {
  const { rows, total } = await reportModel.listForPatient(patient.id, paging);
  return { rows: rows.map(publicReport), total };
}

async function getOwnedReport(patient, reportId) {
  const report = await reportModel.findById(reportId);
  if (!report) throw new ApiError(404, 'Report not found');
  if (Number(report.patient_id) !== Number(patient.id)) throw new ApiError(403, 'Forbidden: not your report');
  return report;
}

async function downloadReport(patient, reportId) {
  const report = await getOwnedReport(patient, reportId);
  // Path traversal guard: stored name is server-generated; resolve and confine.
  const dir = uploadDir();
  const absolutePath = path.resolve(dir, path.basename(report.stored_filename));
  if (!absolutePath.startsWith(dir + path.sep)) throw new ApiError(400, 'Invalid file path');
  if (!fs.existsSync(absolutePath)) throw new ApiError(404, 'Report file not found');
  return { report, absolutePath };
}

async function deleteReport(patient, reportId) {
  const report = await getOwnedReport(patient, reportId);
  await reportModel.deleteById(report.id);
  const absolutePath = path.resolve(uploadDir(), path.basename(report.stored_filename));
  await fs.promises.unlink(absolutePath).catch(() => {}); // missing file is safe
  return report;
}
module.exports = { uploadReport, listReports, downloadReport, deleteReport, uploadDir, publicReport };
