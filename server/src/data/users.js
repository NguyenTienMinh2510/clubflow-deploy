import { query } from '../db.js';

const COLUMNS = 'id, name, email, password_hash, role, student_id, faculty, phone';

export async function createApplicant({ name, email, studentId, faculty, phone }) {
  const { rows } = await query(
    `INSERT INTO users (id, name, email, role, student_id, faculty, phone)
     VALUES (gen_random_uuid(), $1, $2, 'applicant', $3, $4, $5)
     ON CONFLICT (email) DO NOTHING RETURNING ${COLUMNS}`,
    [name, email, studentId, faculty, phone],
  );
  return rows[0] ?? null;
}

export async function findUserByEmail(email) {
  const { rows } = await query(`SELECT ${COLUMNS} FROM users WHERE email = $1`, [email]);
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
