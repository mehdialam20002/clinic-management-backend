const multer = require('multer');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'File too large. Maximum size is 5 MB' });
    }
    return res.status(400).json({ success: false, message: `Upload error: ${err.message}` });
  }
  const status = err.statusCode || 500;
  if (status >= 500) console.error(err);
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error' : (err.message || 'Internal server error');
  return res.status(status).json({ success: false, message });
}
function notFound(req, res) {
  return res.status(404).json({ success: false, message: 'Route not found' });
}
module.exports = { errorHandler, notFound };
