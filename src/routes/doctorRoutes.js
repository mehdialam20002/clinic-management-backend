const router = require('express').Router();
const doctorController = require('../controllers/doctorController');
const { authenticate } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { doctorSearchSchema } = require('../validators/schemas');
router.get('/', authenticate, validate(doctorSearchSchema, 'query'), doctorController.listDoctors);
module.exports = router;
