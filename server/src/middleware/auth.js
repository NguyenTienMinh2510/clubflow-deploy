import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { forbidden, unauthenticated } from '../errors.js';

const TOKEN_LIFETIME = '8h'; // rubric: exp at most 24 hours

// The only place a token is made: sign-in (01-auth.md) and the test helper.
export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { algorithm: 'HS256', expiresIn: TOKEN_LIFETIME });

// Sets req.user = { id, role } from a valid Bearer token. The role comes from the token only.
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(unauthenticated());
  try {
    // verify, never decode: checks the signature, alg and exp.
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(unauthenticated('Your session is not valid. Sign in again.'));
  }
}

export const requireRole =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user?.role) ? next() : next(forbidden());
