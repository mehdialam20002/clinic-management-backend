const userModel = require('../models/userModel');
const { success, paginationParams } = require('../utils/response');
exports.listDoctors = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginationParams(req.query);
    const { rows, total } = await userModel.searchDoctors({ specialization: req.query.specialization, limit, offset });
    return success(res, 200, 'Doctors fetched successfully', {
      doctors: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) { return next(e); }
};
