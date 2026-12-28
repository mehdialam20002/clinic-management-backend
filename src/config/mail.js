const nodemailer = require('nodemailer');

let transporter;
const sentEmails = []; // populated only with the json/test transport

function createTransporter() {
  if (process.env.MAIL_TRANSPORT === 'json' || process.env.NODE_ENV === 'test') {
    return nodemailer.createTransport({ jsonTransport: true });
  }
  if (!process.env.SMTP_HOST) {
    // No SMTP configured: log-only transport so the API still runs locally.
    return nodemailer.createTransport({ jsonTransport: true });
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

function getTransporter() {
  if (!transporter) transporter = createTransporter();
  return transporter;
}

// Test hook: inject a stub/failing transporter.
function setTransporterForTests(t) { transporter = t; }

async function sendMail({ to, subject, text, html }) {
  const info = await getTransporter().sendMail({
    from: process.env.EMAIL_FROM || 'Clinic <no-reply@clinic.local>',
    to, subject, text, html,
  });
  sentEmails.push({ to, subject, text });
  return info;
}

module.exports = { sendMail, sentEmails, setTransporterForTests };
