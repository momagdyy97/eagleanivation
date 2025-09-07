require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const nodemailer = require('nodemailer');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1); // good if behind reverse proxy (Render/Heroku/Cloudflare)

app.use(helmet({ contentSecurityPolicy: false })); // keep Bootstrap CDN simple
app.use(morgan('tiny'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static with long cache for assets
app.use('/css', express.static(path.join(__dirname, 'public/css'), { maxAge: '7d' }));
app.use('/js',  express.static(path.join(__dirname, 'public/js'),  { maxAge: '7d' }));
app.use('/img', express.static(path.join(__dirname, 'public/img'), { maxAge: '30d' }));
app.use(express.static('public', { extensions: ['html'] }));

app.get('/health', (_req, res) => res.json({ ok: true }));

// Rate-limit contact endpoint (60 req / hour per IP)
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 60,
  message: { ok:false, error: 'Too many attempts, please try again later.' }
});
app.post('/api/contact', contactLimiter, async (req, res) => {
  const { name, email, phone, message } = (req.body || {});
  if (!name || !email || !message) {
    return res.status(400).json({ ok:false, error:'Missing required fields.' });
  }

  const hasSMTP = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.TO_EMAIL;
  try {
    if (hasSMTP) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,                         // e.g. smtp.office365.com
        port: Number(process.env.SMTP_PORT || 587),
        secure: false,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });

      const fromName = process.env.SMTP_FROM_NAME || 'Eagle Anivation Website';
      const info = await transporter.sendMail({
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
        `
      });

      console.log('Email sent:', info.messageId);
      return res.json({ ok:true, sent:true });
    } else {
      console.log('Lead (no SMTP configured):', { name, email, phone, message });
      return res.json({ ok:true, sent:false });
    }
  } catch (err) {
    console.error('Contact error:', err);
    return res.status(500).json({ ok:false, error:'Unable to process your request now.' });
  }
});

// SPA-ish fallback to index on unknown paths at root
app.use((_req, res) => res.status(404).sendFile(path.join(__dirname, 'public/index.html')));

app.listen(PORT, () => console.log(`Eagle Anivation Stage 1 → http://localhost:${PORT}`));
