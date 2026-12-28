const ApiError = require('../utils/ApiError');
const appointmentModel = require('../models/appointmentModel');
const userModel = require('../models/userModel');
const notifications = require('./notificationService');

function toMysqlDateTime(date) {
  return new Date(date).toISOString().slice(0, 19).replace('T', ' ');
}

async function createAppointment(patient, { doctor_id, appointment_date, reason }) {
  const doctor = await userModel.findDoctorById(doctor_id);
  if (!doctor) throw new ApiError(404, 'Doctor not found');
  const appointment = await appointmentModel.create({
    patientId: patient.id, doctorId: doctor_id,
    appointmentDate: toMysqlDateTime(appointment_date), reason,
  });
  // Saved first; email failure cannot undo it.
  const patientUser = await userModel.findById(patient.id);
  await notifications.notifyDoctorNewRequest({
    doctor, patient: { name: (patientUser && patientUser.name) || 'A patient' }, appointment,
  });
  return appointment;
}

async function listAppointments(user, { status, limit, offset }) {
  return appointmentModel.listForUser({ userId: user.id, role: user.role, status, limit, offset });
}

async function transition(doctor, appointmentId, action) {
  const appointment = await appointmentModel.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (Number(appointment.doctor_id) !== Number(doctor.id)) {
    throw new ApiError(403, 'You are not the assigned doctor for this appointment');
  }
  const rules = {
    accept: { from: 'REQUESTED', to: 'ACCEPTED' },
    reject: { from: 'REQUESTED', to: 'REJECTED' },
    complete: { from: 'ACCEPTED', to: 'COMPLETED' },
  };
  const rule = rules[action];
  if (appointment.status !== rule.from) {
    throw new ApiError(409, `Cannot ${action} an appointment in ${appointment.status} status`);
  }
  if (action === 'complete') {
    const notes = await appointmentModel.countNotes(appointmentId);
    if (notes < 1) throw new ApiError(422, 'Doctor notes are required before completing an appointment');
  }
  const changed = await appointmentModel.transition({
    id: appointmentId, doctorId: doctor.id, fromStatus: rule.from, toStatus: rule.to,
  });
  if (!changed) throw new ApiError(409, 'Appointment status changed concurrently; please retry');
  const updated = await appointmentModel.findById(appointmentId);
  if (action === 'accept' || action === 'reject') {
    const patient = await userModel.findById(appointment.patient_id);
    const doctorUser = await userModel.findById(doctor.id);
    await notifications.notifyPatientStatus({
      patient, doctor: doctorUser, appointment: updated, status: rule.to,
    });
  }
  return updated;
}
module.exports = { createAppointment, listAppointments, transition };
