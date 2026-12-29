import { query } from '../db.js';

const COLUMNS = 'id, name, email, email_verified, password_hash, role, student_id, faculty, phone';

export async function createApplicant({ name, email, studentId, faculty, phone, passwordHash = null }) {
  const { rows } = await query(
    `INSERT INTO users (id, name, email, role, student_id, faculty, phone, password_hash, email_verified)
     VALUES (gen_random_uuid(), $1, lower($2), 'applicant', $3, $4, $5, $6, $7)
     ON CONFLICT (lower(email)) DO NOTHING RETURNING ${COLUMNS}`,
    [name, email, studentId, faculty, phone, passwordHash, passwordHash === null],
  );
  return rows[0] ?? null;
}

export async function findUserByEmail(email) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM users WHERE lower(email) = lower($1)`, [email]);
  return rows[0] ?? null;
}

export async function signInWithGoogle(email) {
  const user = await findUserByEmail(email);
  if (!user || user.email_verified) return user;
  // A stranger could have signed up with this address before its owner proved it through Google.
  const { rows } = await query(
    `UPDATE users SET email_verified = true, password_hash = NULL
     WHERE id = $1 RETURNING ${COLUMNS}`,
    [user.id],
  );
  return rows[0] ?? null;
}

export async function findUserById(id) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

// The user object of 01-auth.md. Only applicants carry studentId, faculty and phone; the hash never leaves.
export function toUser(row) {
  const user = { id: row.id, name: row.name, email: row.email, role: row.role };
  if (row.role === 'applicant')
    Object.assign(user, { studentId: row.student_id, faculty: row.faculty, phone: row.phone });
  return user;
}
