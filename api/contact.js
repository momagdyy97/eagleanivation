const nodemailer = require('nodemailer');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { name, email, phone, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, error: 'Missing required fields.' });
  }

  const hasSMTP = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.TO_EMAIL;

  try {
    if (hasSMTP) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,           // e.g. smtp.office365.com
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      });

      const fromName = process.env.SMTP_FROM_NAME || 'Eagle Anivation Website';

      await transporter.sendMail({
        from: `"${fromName}" <${process.env.SMTP_USER}>`,
        to: process.env.TO_EMAIL,
        replyTo: `${name} <${email}>`,
        subject: `New lead from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nPhone: ${phone || '-'}\n\nMessage:\n${message}`,
        html: `
          <h3>New Lead</h3>
          <p><b>Name:</b> ${name}</p>
          <p><b>Email:</b> ${email}</p>
          <p><b>Phone:</b> ${phone || '-'}</p>
          <p><b>Message:</b><br/>${String(message).replace(/\n/g, '<br/>')}</p>
        `,
      });

      return res.status(200).json({ ok: true, sent: true });
    } else {
      console.log('Lead (no SMTP configured):', { name, email, phone, message });
      return res.status(200).json({ ok: true, sent: false });
    }
  } catch (err) {
    console.error('Contact error:', err);
    return res.status(500).json({ ok: false, error: 'Unable to process your request now.' });
  }
};
