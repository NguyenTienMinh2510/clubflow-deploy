-- ClubFlow schema (PostgreSQL 17). The only place tables are defined: `npm run seed` runs this
-- file, then inserts the seed. IDs are the contract's text IDs (sab-2026, p-content, A01, I-A01 …).
-- Owner: Minh (#115). 02/03 columns from Anh (A-0 #93); 04/06 columns follow docs/api/04 and 06
-- until Sơn confirms them (S-0 #103).

DROP TABLE IF EXISTS notifications, result_decisions, results, assessments, interviews, schedules,
  application_windows, applications, cv_files, interviewer_availability, interviewer_positions, campaign_rooms,
  rooms, interview_windows, positions, campaigns, users CASCADE;

CREATE TABLE users (
  id            text PRIMARY KEY,
  name          text NOT NULL,
  email         text NOT NULL,
  email_verified boolean NOT NULL DEFAULT true,
  password_hash text,                -- bcrypt; NULL disables password sign-in
  role          text NOT NULL CHECK (role IN ('executive', 'applicant', 'interviewer')),
  student_id    text,
  faculty       text,
  phone         text
);
CREATE UNIQUE INDEX users_email_lower ON users (lower(email));

-- 02: the public (published) version lives in these columns and in positions/interview_windows;
-- the executive's saved working draft is a separate document that survives restarts.
CREATE TABLE campaigns (
  id              text PRIMARY KEY,
  club            text NOT NULL,
  name            text NOT NULL,
  description     text NOT NULL,
  instructions    text NOT NULL,
  opens_at        timestamptz NOT NULL,
  closes_at       timestamptz NOT NULL,
  status          text NOT NULL CHECK (status IN ('draft', 'published')),
  closed_early_at timestamptz,
  working_draft   jsonb,             -- NULL: no saved draft
  -- 03: the one canonical interview setup of the campaign
  interview_date  date NOT NULL UNIQUE, -- so two campaigns never book one room or person twice
  slot_minutes    integer NOT NULL CHECK (slot_minutes IN (15, 20, 30)),
  CHECK (opens_at < closes_at)
);

-- Published position catalogue. IDs are stable and never reused.
CREATE TABLE positions (
  id           text PRIMARY KEY,
  campaign_id  text NOT NULL REFERENCES campaigns (id),
  sort_order   integer NOT NULL,
  title        text NOT NULL,
  short_name   text NOT NULL,
  department   text NOT NULL,
  quota        integer CHECK (quota > 0),
  description  text NOT NULL,
  requirements text NOT NULL,
  UNIQUE (campaign_id, sort_order) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE interview_windows (
  id          text PRIMARY KEY,
  campaign_id text NOT NULL REFERENCES campaigns (id),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  CHECK (starts_at < ends_at)
);

-- The shared room catalogue; a campaign's selection is campaign_rooms (no row: no room selected).
CREATE TABLE rooms (
  id   text PRIMARY KEY,
  name text NOT NULL
);

CREATE TABLE campaign_rooms (
  campaign_id text NOT NULL REFERENCES campaigns (id),
  room_id     text NOT NULL REFERENCES rooms (id),
  PRIMARY KEY (campaign_id, room_id)
);

-- Which positions an interviewer may interview for. Not a permission to read CVs.
CREATE TABLE interviewer_positions (
  campaign_id text NOT NULL REFERENCES campaigns (id),
  user_id     text NOT NULL REFERENCES users (id),
  position_id text NOT NULL REFERENCES positions (id),
  PRIMARY KEY (campaign_id, user_id, position_id)
);

CREATE TABLE interviewer_availability (
  id          serial PRIMARY KEY,
  campaign_id text NOT NULL REFERENCES campaigns (id),
  user_id     text NOT NULL REFERENCES users (id),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  CHECK (starts_at < ends_at)
);

-- 04: CV bytes when no bucket is configured (src/storage.js), and always the seeded sample CV.
-- Never on disk: the host's file system may be temporary.
CREATE TABLE cv_files (
  name text PRIMARY KEY, -- server-generated, never the uploaded file name
  data bytea NOT NULL
);

CREATE TABLE applications (
  id               text PRIMARY KEY,
  campaign_id      text NOT NULL REFERENCES campaigns (id),
  position_id      text NOT NULL REFERENCES positions (id),
  applicant_id     text NOT NULL REFERENCES users (id),
  submitted_at     timestamptz NOT NULL,
  status           text NOT NULL CHECK (status IN ('submitted', 'shortlisted', 'rejected')),
  rejection_reason text,
  email            text NOT NULL,
  phone            text NOT NULL,
  statement        text NOT NULL,
  cv_file_name     text NOT NULL,     -- the name the applicant uploaded, shown to people
  cv_size_bytes    integer NOT NULL CHECK (cv_size_bytes BETWEEN 1 AND 5242880),
  cv_path          text NOT NULL,     -- name in cv_files or in the bucket
  note             text NOT NULL DEFAULT '', -- executive's private note, never shown to others
  UNIQUE (applicant_id, position_id) -- R3: one application per position
);

CREATE TABLE application_windows (
  application_id text NOT NULL REFERENCES applications (id),
  window_id      text NOT NULL REFERENCES interview_windows (id),
  PRIMARY KEY (application_id, window_id)
);

-- 05: one schedule per campaign; one interview row per application.
CREATE TABLE schedules (
  campaign_id  text PRIMARY KEY REFERENCES campaigns (id),
  status       text NOT NULL CHECK (status IN ('none', 'draft', 'confirmed')),
  params       jsonb,
  confirmed_at timestamptz
);

CREATE TABLE interviews (
  id             text PRIMARY KEY,   -- I-<application id>
  campaign_id    text NOT NULL REFERENCES campaigns (id),
  application_id text NOT NULL UNIQUE REFERENCES applications (id),
  status         text NOT NULL CHECK (status IN ('proposed', 'conflict', 'unassigned')),
  starts_at      timestamptz,
  ends_at        timestamptz,
  interviewer_id text REFERENCES users (id),
  room_id        text REFERENCES rooms (id),
  reason         text
);

-- 06: one assessment per interview.
CREATE TABLE assessments (
  id             text PRIMARY KEY,   -- AS-<interview id>
  interview_id   text NOT NULL UNIQUE REFERENCES interviews (id),
  interviewer_id text NOT NULL REFERENCES users (id),
  comment        text NOT NULL,
  score_fit           integer CHECK (score_fit BETWEEN 1 AND 5),
  score_communication integer CHECK (score_communication BETWEEN 1 AND 5),
  score_motivation    integer CHECK (score_motivation BETWEEN 1 AND 5),
  recommendation text CHECK (recommendation IN ('pass', 'fail')),
  submitted_at   timestamptz NOT NULL
);

-- 07
CREATE TABLE results (
  campaign_id  text PRIMARY KEY REFERENCES campaigns (id),
  status       text NOT NULL CHECK (status IN ('unpublished', 'published')),
  published_at timestamptz
);

CREATE TABLE result_decisions (
  application_id text PRIMARY KEY REFERENCES applications (id),
  decision       text NOT NULL CHECK (decision IN ('pass', 'fail'))
);

CREATE TABLE notifications (
  id             text PRIMARY KEY,   -- N-<application id>
  applicant_id   text NOT NULL REFERENCES users (id),
  application_id text NOT NULL REFERENCES applications (id),
  message        text NOT NULL,
  created_at     timestamptz NOT NULL
);
