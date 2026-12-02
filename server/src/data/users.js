import { query } from '../db.js';

const COLUMNS = 'id, name, email, password_hash, role, student_id, faculty, phone';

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
