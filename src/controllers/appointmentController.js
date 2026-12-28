const appointmentService = require('../services/appointmentService');
const noteService = require('../services/noteService');
const { success, paginationParams } = require('../utils/response');
exports.create = async (req, res, next) => {
  try {
    const patient = { ...req.user };
    const appointment = await appointmentService.createAppointment(patient, req.body);
    return success(res, 201, 'Appointment created successfully', appointment);
  } catch (e) { return next(e); }
};
exports.list = async (req, res, next) => {
  try {
    const { page, limit, offset } = paginationParams(req.query);
    const { rows, total } = await appointmentService.listAppointments(req.user, { status: req.query.status, limit, offset });
    return success(res, 200, 'Appointments fetched successfully', {
      appointments: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (e) { return next(e); }
};
const transition = (action, message) => async (req, res, next) => {
  try { return success(res, 200, message, await appointmentService.transition(req.user, req.params.id, action)); }
  catch (e) { return next(e); }
};
exports.accept = transition('accept', 'Appointment accepted successfully');
exports.reject = transition('reject', 'Appointment rejected successfully');
exports.complete = transition('complete', 'Appointment completed successfully');
exports.addNote = async (req, res, next) => {
  try { return success(res, 201, 'Doctor note added successfully', await noteService.addNote(req.user, req.params.id, req.body.note)); }
  catch (e) { return next(e); }
};
exports.listNotes = async (req, res, next) => {
  try { return success(res, 200, 'Doctor notes fetched successfully', await noteService.listNotes(req.user, req.params.id)); }
  catch (e) { return next(e); }
};
