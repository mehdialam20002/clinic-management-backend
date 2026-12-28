const patientService = require('../services/patientService');
const { success } = require('../utils/response');
exports.getOwnProfile = async (req, res, next) => {
  try { return success(res, 200, 'Profile fetched successfully', await patientService.getOwnProfile(req.user)); }
  catch (e) { return next(e); }
};
exports.updateOwnProfile = async (req, res, next) => {
  try { return success(res, 200, 'Profile updated successfully', await patientService.updateOwnProfile(req.user, req.body)); }
  catch (e) { return next(e); }
};
exports.getPatientProfile = async (req, res, next) => {
  try { return success(res, 200, 'Profile fetched successfully', await patientService.getProfileForDoctor(req.user, req.params.patientId)); }
  catch (e) { return next(e); }
};
