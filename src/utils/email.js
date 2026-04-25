const nodemailer = require('nodemailer');

const sendEmail = async (options) => {
  // If no SMTP configured, log it and skip to avoid crashing
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.warn('⚠️ Email notification skipped: SMTP credentials not found in .env');
    console.log('--- Email Details ---');
    console.log(`To: ${options.email}`);
    console.log(`Subject: ${options.subject}`);
    console.log(`Message: ${options.message}`);
    console.log('---------------------');
    return;
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
    secure: false, 
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  try {
    const info = await transporter.sendMail({
      from: `"UnFold Team" <${process.env.SMTP_USER}>`,
      to: options.email,
      subject: options.subject,
      text: options.message,
      html: options.html,
    });
    console.log(`✅ Email sent successfully to ${options.email}. Message ID: ${info.messageId}`);
  } catch (error) {
    console.error(`❌ Failed to send email to ${options.email}:`, error.message);
    throw error; // Re-throw so controller can handle it if needed
  }
};

module.exports = sendEmail;
