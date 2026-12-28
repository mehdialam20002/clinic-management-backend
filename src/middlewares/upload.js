const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { MAX_FILE_SIZE } = require('../constants');

const ALLOWED = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter(req, file, cb) {
    const ext = (file.originalname.match(/\.[^.]+$/) || [''])[0].toLowerCase();
    if (!ALLOWED[file.mimetype] || !ALLOWED[file.mimetype].includes(ext)) {
      return cb(new ApiError(400, 'Unsupported file type. Allowed: PDF, JPG, JPEG, PNG'));
    }
    return cb(null, true);
  },
});

module.exports = upload;
