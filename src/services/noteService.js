const ApiError = require('../utils/ApiError');
const appointmentModel = require('../models/appointmentModel');
const noteModel = require('../models/noteModel');

async function getAppointmentOr404(id) {
  const appointment = await appointmentModel.findById(id);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  return appointment;
}
async function addNote(doctor, appointmentId, note) {
  const appointment = await getAppointmentOr404(appointmentId);
  if (Number(appointment.doctor_id) !== Number(doctor.id)) {
    throw new ApiError(403, 'Only the assigned doctor can add notes');
  }
  if (!['ACCEPTED', 'COMPLETED'].includes(appointment.status)) {
    throw new ApiError(409, 'Notes can only be added to ACCEPTED or COMPLETED appointments');
  }
  return noteModel.create({
    appointmentId, doctorId: doctor.id, patientId: appointment.patient_id, note,
  });
}
async function listNotes(user, appointmentId) {
  const appointment = await getAppointmentOr404(appointmentId);
  const isPatient = user.role === 'PATIENT' && Number(appointment.patient_id) === Number(user.id);
  const isDoctor = user.role === 'DOCTOR' && Number(appointment.doctor_id) === Number(user.id);
  if (!isPatient && !isDoctor) throw new ApiError(403, 'Forbidden: not your appointment');
  return noteModel.listForAppointment(appointmentId);
}
module.exports = { addNote, listNotes };
