// CVs in a bucket: a small fake S3 server stands in for Neon Object Storage.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const objects = new Map();
let refuse = false;
const bucket = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const key = new URL(req.url, 'http://bucket').pathname;
  if (refuse) return res.writeHead(403).end('<Error><Code>AccessDenied</Code></Error>');
  if (req.method === 'PUT') {
    objects.set(key, Buffer.concat(chunks));
    return res.end();
  }
  if (objects.has(key)) return res.end(objects.get(key));
  res.writeHead(404).end('<Error><Code>NoSuchKey</Code></Error>');
});

let srv, helpers, state, pool, pdf;
before(async () => {
  await new Promise((ok) => bucket.listen(0, '127.0.0.1', ok));
  // Before the first import of config.js, which reads the environment once.
  process.env.AWS_ENDPOINT_URL_S3 = `http://127.0.0.1:${bucket.address().port}`;
  Object.assign(process.env, { S3_REGION: 'test', S3_ACCESS_KEY_ID: 'test', S3_SECRET_ACCESS_KEY: 'test' });
  helpers = await import('./helpers.js');
  state = await import('./application-state.js');
  ({ pool } = await import('../src/db.js'));
  pdf = await readFile(new URL('../../mock/data/cv.pdf', import.meta.url));
  srv = await helpers.startTestServer();
});
after(async () => {
  if (srv) await srv.close();
  bucket.close();
});

const download = (token, id) => fetch(`${srv.url}/api/applications/${id}/cv`, { headers: helpers.authHeader(token) });

test('an uploaded CV goes to the bucket, not the table, and downloads unchanged', async () => {
  const token = await helpers.login(srv, 'studentB');
  const created = await state.submitApplication(srv, token, { bytes: pdf, positionId: 'p-content' });
  assert.equal(created.status, 201);
  const id = created.body.application.id;
  const { cv_path: name } = (await pool.query('SELECT cv_path FROM applications WHERE id = $1', [id])).rows[0];
  assert.deepEqual([...objects.keys()], [`/uploads/cv/${name}`]);
  assert.equal((await pool.query('SELECT 1 FROM cv_files WHERE name = $1', [name])).rowCount, 0);
  const file = await download(token, id);
  assert.equal(file.status, 200);
  assert.deepEqual(Buffer.from(await file.arrayBuffer()), pdf);
  assert.equal((await download(await helpers.login(srv, 'studentA'), id)).status, 403, 'Still private');

  objects.clear();
  assert.equal((await download(token, id)).status, 404, 'A missing file is not a server error');
});

test('a seeded CV still downloads', async () => {
  assert.equal((await download(await helpers.login(srv, 'studentA'), 'A01')).status, 200);
});

test('no application is saved when the bucket refuses the file', async () => {
  const token = await helpers.login(srv, 'studentB');
  const count = async () => (await pool.query('SELECT 1 FROM applications')).rowCount;
  const before = await count();
  refuse = true;
  const failed = await state.submitApplication(srv, token, { bytes: pdf, positionId: 'p-comms' });
  refuse = false;
  assert.equal(failed.status, 500);
  assert.equal(await count(), before);
});
