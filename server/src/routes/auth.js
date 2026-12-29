// 01-auth.md: password and Google sign-in and registration.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { badRequest, conflict, unauthenticated } from '../errors.js';
import { verifyGoogle } from '../google.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { createApplicant, findUserByEmail, findUserById, signInWithGoogle, toUser } from '../data/users.js';

// Compared against when the e-mail is unknown, so both failures take about as long as each other.
const NO_USER_HASH = bcrypt.hashSync('no account has this password', 10);
const WRONG_SIGN_IN = 'The e-mail or password is not correct.';

export const authRouter = Router();

const faculties = [
  'Information Technology',
  'Mathematics and Computer Science',
  'Physics and Engineering Physics',
  'Chemistry',
  'Biology and Biotechnology',
  'Environment',
  'Geology',
  'Materials Science and Technology',
  'Electronics and Telecommunications',
  'Interdisciplinary Science',
];

authRouter.get('/google', (_req, res) => res.json({ clientId: config.googleClientId }));

async function googleAccount(credential, fields = {}) {
  if (typeof credential !== 'string' || !credential.trim()) fields.credential = 'Sign in with Google.';
  if (Object.keys(fields).length) throw badRequest(fields);
  return verifyGoogle(credential);
}

authRouter.post('/google', async (req, res) => {
  const registration = await googleAccount(req.body?.credential);
  const row = await signInWithGoogle(registration.email);
  if (!row) return res.json({ registration });
  res.json({ token: signToken(row), user: toUser(row) });
});

function applicantProfile(body, fields) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  if (!name || name.length > 100) fields.name = 'Enter a name of 1 to 100 characters.';
  if (!faculties.includes(body.faculty)) fields.faculty = 'Choose your faculty.';
  if (phone.length > 15 || !/^\+?[0-9 ]+$/.test(phone) || phone.replace(/\D/g, '').length < 9)
    fields.phone = 'Enter at least 9 digits and at most 15 characters.';
  return { name, faculty: body.faculty, phone };
}

function readStudentId(value, fields) {
  const studentId = typeof value === 'string' ? value.trim() : '';
  if (!/^\d{8}$/.test(studentId)) fields.studentId = 'Enter your 8-digit student ID.';
  return studentId;
}

async function registerApplicant(res, applicant) {
  const row = await createApplicant(applicant);
  if (!row) throw conflict('An account with this e-mail already exists.');
  res.status(201).json({ token: signToken(row), user: toUser(row) });
}

authRouter.post('/register', async (req, res) => {
  const body = req.body ?? {};
  const fields = {};
  const profile = applicantProfile(body, fields);
  const account = await googleAccount(body.credential, fields);
  const studentId = readStudentId(account.studentId ?? body.studentId, fields);
  if (fields.studentId) throw badRequest(fields);
  await registerApplicant(res, { ...profile, email: account.email, studentId });
});

authRouter.post('/sign-up', async (req, res) => {
  const body = req.body ?? {};
  const fields = {};
  const profile = applicantProfile(body, fields);
  const studentId = readStudentId(body.studentId, fields);
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const { password } = body;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    fields.email = 'Enter a valid e-mail of at most 254 characters.';
  if (typeof password !== 'string' || Buffer.byteLength(password) > 72 || [...password].length < 8)
    fields.password = 'Enter at least 8 characters and at most 72 bytes.';
  if (Object.keys(fields).length) throw badRequest(fields);
  const passwordHash = await bcrypt.hash(password, 10);
  await registerApplicant(res, { ...profile, email, studentId, passwordHash });
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};
  const fields = {};
  if (typeof email !== 'string' || !email.trim()) fields.email = 'Enter your e-mail.';
  if (typeof password !== 'string' || !password) fields.password = 'Enter your password.';
  if (Object.keys(fields).length) throw badRequest(fields);

  // The role comes from the account, never from the body.
  const row = await findUserByEmail(email.trim());
  const match = await bcrypt.compare(password, row?.password_hash ?? NO_USER_HASH);
  if (!row?.password_hash || !match) throw unauthenticated(WRONG_SIGN_IN);

  res.json({ token: signToken(row), user: toUser(row) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const row = await findUserById(req.user.id);
  if (!row) throw unauthenticated('Your session is not valid. Sign in again.');
  res.json({ user: toUser(row) });
});
