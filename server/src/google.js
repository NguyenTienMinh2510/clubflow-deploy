import { createPublicKey } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from './config.js';
import { forbidden, unauthenticated } from './errors.js';
import { parseSchoolEmail } from './school-email.js';

let keys = new Map();
let expiresAt = 0;
let retryAt = 0;
let pending;

async function loadKeys() {
  const response = await fetch('https://www.googleapis.com/oauth2/v1/certs', { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error('Could not fetch Google certificates.');
  const certs = await response.json();
  if (!certs || Array.isArray(certs) || !Object.keys(certs).length) throw new Error('Missing Google certificates.');
  const fresh = new Map();
  for (const [kid, pem] of Object.entries(certs)) {
    const key = createPublicKey(pem);
    if (key.asymmetricKeyType !== 'rsa') throw new Error('Invalid Google certificate.');
    fresh.set(kid, key);
  }
  const age = response.headers.get('cache-control')?.match(/\bmax-age=(\d+)/i);
  expiresAt = Date.now() + Number(age?.[1] ?? 0) * 1000;
  keys = fresh;
}

async function googleKey(kid) {
  const now = Date.now();
  if (now < expiresAt && keys.has(kid)) return keys.get(kid);
  // Share in-flight reads and limit refreshes even on failures or a stream of unknown key IDs.
  if (!pending && now >= retryAt) {
    retryAt = now + 60000;
    pending = loadKeys().finally(() => {
      pending = undefined;
    });
  }
  if (pending) await pending;
  else if (now >= expiresAt) throw new Error('Google certificates unavailable.');
  return keys.get(kid);
}

export async function verifyGoogle(credential) {
  const invalid = unauthenticated('Google sign-in failed.');
  if (!config.googleClientId) throw invalid;
  let header;
  try {
    header = jwt.decode(credential, { complete: true })?.header;
  } catch {
    throw invalid;
  }
  if (header?.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) throw invalid;
  const key = await googleKey(header.kid);
  if (!key) throw invalid;
  let claims;
  try {
    claims = jwt.verify(credential, key, {
      algorithms: ['RS256'],
      audience: config.googleClientId,
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
    });
  } catch {
    throw invalid;
  }
  if (!Number.isFinite(claims.exp)) throw invalid;
  const email = typeof claims.email === 'string' ? claims.email.toLowerCase() : '';
  const school = parseSchoolEmail(email);
  if (claims.email_verified !== true || typeof claims.hd !== 'string' || !claims.hd.trim() || !school)
    throw forbidden('Use your school student account.');
  return { name: typeof claims.name === 'string' ? claims.name : '', email, studentId: school.studentId };
}
