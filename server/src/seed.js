// `npm run seed`: drops and recreates every table from db/schema.sql, then inserts the demo data,
// in one transaction. Running it on an empty or an already seeded database gives the same state.
//
// The demo data is the PA#3 mock's (mock/data/*.json), so the contract examples keep their IDs,
// plus the PA#4 additions agreed in the meeting: studentB with one application (A13) and a
// private note on A01. No real student data.
import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { serverRoot } from './config.js';
import { pool, query, withTransaction } from './db.js';

const mockData = resolve(serverRoot, '..', 'mock', 'data');
const read = (name) => JSON.parse(readFileSync(join(mockData, name), 'utf8'));

export const SEED_CV = 'seed-cv.pdf'; // one sample PDF shared by every seeded application
const SEED_CV_DATA = readFileSync(join(mockData, 'cv.pdf'));

const PA4_USERS = [
  {
    id: 'u-studentb',
    name: 'Lý Gia Hân',
    email: 'studentb@clubflow.test',
    password: 'studentb-demo',
    role: 'applicant',
    studentId: '24127377',
    faculty: 'Information Technology',
    phone: '0901 234 511',
  },
];
const PA4_APPLICATIONS = [
  {
    id: 'A13',
    campaignId: 'sab-2026',
    applicantId: 'u-studentb',
    positionId: 'p-events',
    submittedAt: '2026-10-05T09:30:00+07:00',
    status: 'submitted',
    statement: 'I helped run my faculty welcome week and want to support SAB events on the ground.',
    cv: { fileName: 'LyGiaHan_CV.pdf', sizeBytes: 695 },
    email: 'studentb@clubflow.test',
    phone: '0901 234 511',
    windowIds: ['w-1000', 'w-1020', 'w-1040'],
    note: '',
  },
];
const A01_NOTE = 'Check portfolio examples at interview.';

export async function seed() {
  const users = [...read('users.json'), ...PA4_USERS];
  const campaigns = read('campaigns.json');
  const rooms = read('rooms.json');
  const interviewers = read('interviewers.json');
  const applications = [...read('applications.json'), ...PA4_APPLICATIONS].map((a) =>
    a.id === 'A01' ? { ...a, note: A01_NOTE } : a,
  );
  const hashes = await Promise.all(users.map((u) => (u.password ? bcrypt.hash(u.password, 10) : null)));

  await withTransaction(async (db) => {
    await db.query(readFileSync(join(serverRoot, 'db', 'schema.sql'), 'utf8'));
    const insert = (table, row) => {
      const cols = Object.keys(row);
      return db.query(
        `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`,
        Object.values(row),
      );
    };

    for (const [i, u] of users.entries()) {
      await insert('users', {
        id: u.id,
        name: u.name,
        email: u.email,
        password_hash: hashes[i],
        role: u.role,
        student_id: u.studentId ?? null,
        faculty: u.faculty ?? null,
        phone: u.phone ?? null,
      });
    }
    for (const r of rooms) await insert('rooms', { id: r.id, name: r.name });
    for (const c of campaigns) {
      await insert('campaigns', {
        id: c.id,
        club: c.club,
        name: c.name,
        description: c.description,
        instructions: c.instructions,
        opens_at: c.opensAt,
        closes_at: c.closesAt,
        status: c.status,
        interview_date: c.interviewDate,
        slot_minutes: c.slotMinutes,
      });
      for (const [i, p] of c.positions.entries()) {
        await insert('positions', {
          id: p.id,
          campaign_id: c.id,
          sort_order: i,
          title: p.title,
          short_name: p.shortName,
          department: p.department,
          quota: p.quota,
          description: p.description,
          requirements: p.requirements,
        });
      }
      for (const w of c.interviewWindows) {
        await insert('interview_windows', { id: w.id, campaign_id: c.id, starts_at: w.start, ends_at: w.end });
      }
      // The mock selected every room when roomIds was absent; the seed says so explicitly.
      for (const roomId of c.roomIds ?? rooms.map((r) => r.id)) {
        await insert('campaign_rooms', { campaign_id: c.id, room_id: roomId });
      }
      await insert('schedules', { campaign_id: c.id, status: 'none' });
      await insert('results', { campaign_id: c.id, status: 'unpublished' });
    }
    for (const iv of interviewers) {
      for (const positionId of iv.positionIds) {
        await insert('interviewer_positions', {
          campaign_id: iv.campaignId,
          user_id: iv.userId,
          position_id: positionId,
        });
      }
      for (const a of iv.availability) {
        await insert('interviewer_availability', {
          campaign_id: iv.campaignId,
          user_id: iv.userId,
          starts_at: a.start,
          ends_at: a.end,
        });
      }
    }
    await insert('cv_files', { name: SEED_CV, data: SEED_CV_DATA });
    for (const a of applications) {
      await insert('applications', {
        id: a.id,
        campaign_id: a.campaignId,
        position_id: a.positionId,
        applicant_id: a.applicantId,
        submitted_at: a.submittedAt,
        status: a.status,
        rejection_reason: a.rejectionReason ?? null,
        email: a.email,
        phone: a.phone,
        statement: a.statement,
        cv_file_name: a.cv.fileName,
        cv_size_bytes: SEED_CV_DATA.length,
        cv_path: SEED_CV,
        note: a.note ?? '',
      });
      for (const windowId of a.windowIds) {
        await insert('application_windows', { application_id: a.id, window_id: windowId });
      }
    }
  });
}

// A new database has no tables yet: create them with the demo data. Existing data is never touched.
export async function seedIfEmpty() {
  const { rows } = await query("SELECT to_regclass('users') IS NULL AS empty");
  if (!rows[0].empty) return;
  await seed();
  console.log('Empty database: seeded the demo data.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await seed();
    console.log('Seeded the ClubFlow database.');
  } finally {
    await pool.end();
  }
}
