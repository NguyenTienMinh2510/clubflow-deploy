// Refs #107, #112. Found by the real-API browser walk: a Vietnamese CV name came back garbled.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startTestServer, login, send } from './helpers.js';
import { submitApplication } from './application-state.js';

let srv;
before(async () => {
  srv = await startTestServer();
});
after(async () => {
  if (srv) await srv.close();
});

test('an uploaded CV keeps a Vietnamese file name as sent', async () => {
  const pdf = await readFile(new URL('../../mock/data/cv.pdf', import.meta.url));
  const filename = 'Đơn ứng tuyển Nguyễn Hoài An.pdf';
  const token = await login(srv, 'studentB');
  const created = await submitApplication(srv, token, { bytes: pdf, filename, positionId: 'p-content' });
  assert.equal(created.status, 201);
  assert.equal(created.body.application.cv.fileName, filename);
  const read = await send(srv, 'GET', `/api/applications/${created.body.application.id}`, { token });
  assert.equal(read.status, 200);
  assert.equal(read.body.application.cv.fileName, filename);
});
