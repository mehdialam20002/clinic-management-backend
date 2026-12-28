const Joi = require('joi');
const { BLOOD_GROUPS, APPOINTMENT_STATUSES } = require('../constants');

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  email: Joi.string().trim().lowercase().email().max(190).required(),
  password: Joi.string().min(8).max(128).required(),
  role: Joi.string().valid('PATIENT', 'DOCTOR').required(),
  specialization: Joi.when('role', {
    is: 'DOCTOR',
    then: Joi.string().trim().min(2).max(120).required()
      .messages({ 'any.required': 'specialization is required for doctors' }),
    otherwise: Joi.forbidden(),
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().required(),
  password: Joi.string().required(),
});

const doctorSearchSchema = Joi.object({
  specialization: Joi.string().trim().min(1).max(120).optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
});

const profileUpdateSchema = Joi.object({
  date_of_birth: Joi.date().iso().max('now').optional()
    .messages({ 'date.max': 'date_of_birth cannot be in the future' }),
  blood_group: Joi.string().valid(...BLOOD_GROUPS).optional(),
  allergies: Joi.string().trim().max(1000).allow('').optional(),
}).min(1);

const appointmentCreateSchema = Joi.object({
  doctor_id: Joi.number().integer().positive().required(),
  appointment_date: Joi.date().iso().greater('now').required()
    .messages({ 'date.greater': 'appointment_date must be in the future' }),
  reason: Joi.string().trim().min(3).max(500).required(),
  // status intentionally not accepted: stripped by validate() (mass-assignment safe)
});

const appointmentListSchema = Joi.object({
  status: Joi.string().valid(...APPOINTMENT_STATUSES).optional(),
  page: Joi.number().integer().min(1).optional(),
  limit: Joi.number().integer().min(1).max(100).optional(),
});

const noteSchema = Joi.object({
  note: Joi.string().trim().min(1).max(5000).required(),
});

const idParamSchema = Joi.object({
  id: Joi.number().integer().positive().required(),
});
const patientIdParamSchema = Joi.object({
  patientId: Joi.number().integer().positive().required(),
});

module.exports = {
  registerSchema, loginSchema, doctorSearchSchema, profileUpdateSchema,
  appointmentCreateSchema, appointmentListSchema, noteSchema,
  idParamSchema, patientIdParamSchema,
};
