// 01-auth.md: POST /api/auth/login, GET /api/auth/me.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { badRequest, unauthenticated } from '../errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { findUserByEmail, findUserById, toUser } from '../data/users.js';

// Compared against when the e-mail is unknown, so both failures take about as long as each other.
const NO_USER_HASH = bcrypt.hashSync('no account has this password', 10);
const WRONG_SIGN_IN = 'The e-mail or password is not correct.';

export const authRouter = Router();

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
