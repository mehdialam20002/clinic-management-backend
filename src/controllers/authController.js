const authService = require('../services/authService');
const { success } = require('../utils/response');
exports.register = async (req, res, next) => {
  try { const data = await authService.register(req.body); return success(res, 201, 'User registered successfully', data); }
  catch (e) { return next(e); }
};
exports.login = async (req, res, next) => {
  try { const data = await authService.login(req.body); return success(res, 200, 'Login successful', data); }
  catch (e) { return next(e); }
};
