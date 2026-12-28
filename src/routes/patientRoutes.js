const router = require('express').Router();
const patientController = require('../controllers/patientController');
const { authenticate, authorize } = require('../middlewares/auth');
const validate = require('../middlewares/validate');
const { profileUpdateSchema, patientIdParamSchema } = require('../validators/schemas');
router.get('/me/profile', authenticate, authorize('PATIENT'), patientController.getOwnProfile);
router.put('/me/profile', authenticate, authorize('PATIENT'), validate(profileUpdateSchema), patientController.updateOwnProfile);
router.get('/:patientId/profile', authenticate, authorize('DOCTOR'), validate(patientIdParamSchema, 'params'), patientController.getPatientProfile);
module.exports = router;
