const { sendMail } = require('../config/mail');

// Email failure must never undo a successful appointment operation:
// every send is wrapped, logged, and swallowed here.
async function notifySafely(payload) {
  try {
    await sendMail(payload);
    return true;
  } catch (err) {
    console.error('Email notification failed:', err.message);
    return false;
  }
}

function template(title, lines) {
  const text = [title, '', ...lines].join('\n');
  const html = `<h2>${title}</h2>` + lines.map((l) => `<p>${l}</p>`).join('');
  return { text, html };
}

async function notifyDoctorNewRequest({ doctor, patient, appointment }) {
  const { text, html } = template('New appointment request', [
    `Hello Dr. ${doctor.name},`,
    `${patient.name} has requested an appointment on ${appointment.appointment_date}.`,
    `Reason: ${appointment.reason}`,
    'Please log in to accept or reject this request.',
  ]);
  return notifySafely({ to: doctor.email, subject: 'New appointment request', text, html });
}
async function notifyPatientStatus({ patient, doctor, appointment, status }) {
  const { text, html } = template(`Appointment ${status.toLowerCase()}`, [
    `Hello ${patient.name},`,
    `Your appointment with Dr. ${doctor.name} on ${appointment.appointment_date} has been ${status.toLowerCase()}.`,
  ]);
  return notifySafely({ to: patient.email, subject: `Your appointment was ${status.toLowerCase()}`, text, html });
}
module.exports = { notifyDoctorNewRequest, notifyPatientStatus, notifySafely };
