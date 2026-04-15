/**
 * Portfolio Backend — server.js
 * Serves static files + handles contact form with rate limiting.
 * Run: node server.js
 */

'use strict';

const path    = require('path');
const fs      = require('fs');

/* Load .env if present (for local dev without dotenv package) */
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8')
    .split('\n')
    .forEach(line => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const idx = trimmed.indexOf('=');
      if (idx === -1) return;
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) process.env[key] = val;
    });
}

const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');
const rateLimit  = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app  = express();
const PORT = process.env.PORT || 3000;

/* ─── Security Headers ──────────────────────────────────── */
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
      styleSrc:    ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc:     ["'self'", "https://fonts.gstatic.com"],
      connectSrc:  ["'self'"],
      imgSrc:      ["'self'", "data:"],
      objectSrc:   ["'none'"],
      frameSrc:    ["'none'"],
      upgradeInsecureRequests: []
    }
  },
  crossOriginEmbedderPolicy: false
}));

app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false, limit: '10kb' }));

/* ─── General Rate Limiter ──────────────────────────────── */
app.use(rateLimit({
  windowMs: 15 * 60 * 1000, /* 15 min */
  max:      200,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many requests, please try again later.' }
}));

/* ─── Contact Form Rate Limiter ─────────────────────────── */
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, /* 1 hour */
  max:      5,
  keyGenerator: req => req.ip,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { error: 'Too many contact form submissions. Please try again in an hour.' }
});

/* ─── Static Files ──────────────────────────────────────── */
app.use(express.static(path.join(__dirname), {
  index: 'index.html',
  dotfiles: 'deny',     /* never serve .env, .git, etc. */
  setHeaders: (res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
  }
}));

/* ─── Email Transporter ─────────────────────────────────── */
function createTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  if (!user || !pass) return null;

  return nodemailer.createTransport({
    host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
    port:   parseInt(process.env.EMAIL_PORT || '587', 10),
    secure: process.env.EMAIL_SECURE === 'true',
    auth:   { user, pass }
  });
}

/* ─── POST /api/contact ─────────────────────────────────── */
app.post('/api/contact', contactLimiter, async (req, res) => {
  const { name, email, subject, message } = req.body;

  /* Server-side validation */
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  if (typeof name    !== 'string' || name.length    > 100)  return res.status(400).json({ error: 'Invalid name.' });
  if (typeof email   !== 'string' || email.length   > 254)  return res.status(400).json({ error: 'Invalid email.' });
  if (typeof message !== 'string' || message.length > 2000) return res.status(400).json({ error: 'Message too long.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))        return res.status(400).json({ error: 'Invalid email format.' });

  /* Strip HTML from all fields */
  const clean = s => String(s).replace(/<[^>]*>/g, '').trim();
  const cleanName    = clean(name);
  const cleanEmail   = clean(email);
  const cleanSubject = clean(subject || 'Portfolio Contact');
  const cleanMessage = clean(message);

  const transporter = createTransporter();

  if (!transporter) {
    /* Email not configured — still return 200 for static deployments */
    console.log(`[Contact] From: ${cleanEmail} | Subject: ${cleanSubject}`);
    return res.json({ success: true });
  }

  try {
    await transporter.sendMail({
      from:    `"${cleanName}" <${process.env.EMAIL_USER}>`,
      replyTo: cleanEmail,
      to:      process.env.EMAIL_TO || process.env.EMAIL_USER,
      subject: `[Portfolio] ${cleanSubject}`,
      text:    `Name: ${cleanName}\nEmail: ${cleanEmail}\n\n${cleanMessage}`,
      html:    `<p><strong>From:</strong> ${cleanName} &lt;${cleanEmail}&gt;</p>
                <p><strong>Subject:</strong> ${cleanSubject}</p>
                <hr>
                <p>${cleanMessage.replace(/\n/g, '<br>')}</p>`
    });

    res.json({ success: true });
  } catch (err) {
    console.error('[Contact] Email error:', err.message);
    res.status(500).json({ error: 'Failed to send message. Please email directly.' });
  }
});

/* ─── 404 ────────────────────────────────────────────────── */
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

/* ─── Start ──────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log(`Portfolio running at http://localhost:${PORT}`);
});
