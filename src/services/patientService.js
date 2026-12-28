const ApiError = require('../utils/ApiError');
const patientModel = require('../models/patientModel');

function formatProfile(p) {
  return {
    patient_id: p.patient_id, name: p.name, email: p.email,
    date_of_birth: p.date_of_birth ? String(p.date_of_birth).slice(0, 10) : null,
    blood_group: p.blood_group, allergies: p.allergies,
    created_at: p.created_at, updated_at: p.updated_at,
  };
}
async function getOwnProfile(patient) {
  const profile = await patientModel.getProfile(patient.id);
  if (!profile) throw new ApiError(404, 'Patient profile not found');
  return formatProfile(profile);
}
async function updateOwnProfile(patient, data) {
  const update = {};
  if (data.date_of_birth) update.date_of_birth = new Date(data.date_of_birth).toISOString().slice(0, 10);
  if (data.blood_group !== undefined) update.blood_group = data.blood_group;
  if (data.allergies !== undefined) update.allergies = data.allergies;
  const profile = await patientModel.updateProfile(patient.id, update);
  if (!profile) throw new ApiError(404, 'Patient profile not found');
  return formatProfile(profile);
}
async function getProfileForDoctor(doctor, patientId) {
  const allowed = await patientModel.doctorHasEligibleAppointment(doctor.id, patientId);
  if (!allowed) {
    throw new ApiError(403, 'Doctor can view patient profile only with an ACCEPTED or COMPLETED appointment');
  }
  const profile = await patientModel.getProfile(patientId);
  if (!profile) throw new ApiError(404, 'Patient profile not found');
  return formatProfile(profile);
}
module.exports = { getOwnProfile, updateOwnProfile, getProfileForDoctor };
