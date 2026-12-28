const reportService = require('../services/reportService');
const { success, paginationParams } = require('../utils/response');
exports.upload = async (req, res, next) => {
  try { return success(res, 201, 'Report uploaded successfully', await reportService.uploadReport(req.user, req.body && req.body.title, req.file)); }
  catch (e) { return next(e); }
};
exports.list = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginationParams(req.query);
    const { rows, total } = await reportService.listReports(req.user, { limit, offset });
    return success(res, 200, 'Reports fetched successfully', {
      reports: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) { return next(e); }
};
exports.download = async (req, res, next) => {
  try {
    const { report, absolutePath } = await reportService.downloadReport(req.user, req.params.id);
    res.setHeader('Content-Type', report.mime_type);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(report.original_filename)}"`);
    return res.sendFile(absolutePath);
  } catch (e) { return next(e); }
};
exports.remove = async (req, res, next) => {
  try { await reportService.deleteReport(req.user, req.params.id); return success(res, 200, 'Report deleted successfully', null); }
  catch (e) { return next(e); }
};
