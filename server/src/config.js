// The only module that reads process.env. Everything else imports from here.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// server/.env, if present, fills variables that are not already set. No dotenv package:
// KEY=value lines, # comments, optional surrounding quotes.
const envFile = join(serverRoot, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

// S2: no secret has a default. Without these the server must not start.
const missing = ['DATABASE_URL', 'JWT_SECRET'].filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing environment variable(s): ${missing.join(', ')}. Copy .env.example to .env and set them.`);
  process.exit(1);
}

const appToday = process.env.APP_TODAY ?? '2026-10-20T10:00:00+07:00';
if (Number.isNaN(Date.parse(appToday))) {
  console.error(`APP_TODAY must be an ISO date-time with offset, got "${appToday}".`);
  process.exit(1);
}

// AWS_* are the names `neon env pull` writes. Vercel functions reserve them, so S3_* wins there.
const storageEnv = (name) => process.env[`S3_${name}`] ?? process.env[`AWS_${name}`];
const storage = process.env.AWS_ENDPOINT_URL_S3
  ? {
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      region: storageEnv('REGION'),
      accessKeyId: storageEnv('ACCESS_KEY_ID'),
      secretAccessKey: storageEnv('SECRET_ACCESS_KEY'),
      bucket: 'scanner', // declared in neon.ts
    }
  : null;

export const config = Object.freeze({
  storage,
  port: Number(process.env.PORT ?? 3001),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim() || null,
  // The demo's "now" (see BACKEND.md); business rules never read the machine clock.
  appToday,
});
