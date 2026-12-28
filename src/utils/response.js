function success(res, statusCode, message, data) {
  return res.status(statusCode).json({ success: true, message, data });
}
function paginationParams(query) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (Number.isNaN(page) || page < 1) page = 1;
  if (Number.isNaN(limit) || limit < 1) limit = 10;
  if (limit > 100) limit = 100;
  return { page, limit, offset: (page - 1) * limit };
}
module.exports = { success, paginationParams };
