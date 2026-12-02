import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSteps } from './next-steps.mjs';

const pr = (o) => ({ number: 1, title: 't', isDraft: false, reviewDecision: '', mergeable: 'MERGEABLE',
  statusCheckRollup: [], reviewRequests: [], latestReviews: [], ...o });
const act = (me, p) => nextSteps(me, [pr(p)]).join(' ');

test('Minh reviews a PR by Sơn not yet reviewed by Minh', () => {
  assert.match(act('NguyenTienMinh2510', { author: { login: 'TruongSn' } }), /REVIEW/);
});
test('Minh does not review a PR by Anh unless asked', () => {
  assert.equal(act('NguyenTienMinh2510', { author: { login: 'AnhPham2710apg' } }), '');
  assert.match(act('NguyenTienMinh2510', { author: { login: 'AnhPham2710apg' }, reviewRequests: [{ login: 'NguyenTienMinh2510' }] }), /REVIEW/);
});
test('own PR: approved merges, changes requested fixes, red CI blocks merge', () => {
  const me = { author: { login: 'TruongSn' } };
  // A green check is now required to MERGE; the no-check case has its own test below.
  assert.match(act('TruongSn', { ...me, reviewDecision: 'APPROVED', statusCheckRollup: [{ status: 'COMPLETED', conclusion: 'SUCCESS' }] }), /MERGE/);
  assert.match(act('TruongSn', { ...me, reviewDecision: 'CHANGES_REQUESTED' }), /SỬA THEO REVIEW/);
  assert.match(act('TruongSn', { ...me, reviewDecision: 'APPROVED', statusCheckRollup: [{ conclusion: 'FAILURE' }] }), /CI ĐỎ/);
});
test('own PR with no reviewer names the right reviewer', () => {
  assert.match(act('AnhPham2710apg', { author: { login: 'AnhPham2710apg' } }), /--add-reviewer TruongSn/);
});

// Review on PR #90: MERGE must wait for every reported check to finish green.
const approved = (statusCheckRollup) =>
  act('TruongSn', { author: { login: 'TruongSn' }, reviewDecision: 'APPROVED', statusCheckRollup });
const checkRun = (status, conclusion) => ({ __typename: 'CheckRun', status, conclusion });
const statusContext = (state) => ({ __typename: 'StatusContext', state });

test('MERGE only when every CheckRun and StatusContext finished green', () => {
  assert.match(approved([checkRun('COMPLETED', 'SUCCESS'), statusContext('SUCCESS')]), /: MERGE/);
  assert.match(approved([checkRun('COMPLETED', 'SUCCESS'), checkRun('COMPLETED', 'SKIPPED'), checkRun('COMPLETED', 'NEUTRAL')]), /: MERGE/);
});
test('pending checks wait instead of MERGE', () => {
  for (const rollup of [[checkRun('IN_PROGRESS', null)], [checkRun('QUEUED', null)], [statusContext('PENDING')],
    [checkRun('COMPLETED', 'SUCCESS'), checkRun('IN_PROGRESS', null)]]) {
    assert.doesNotMatch(approved(rollup), /: MERGE/);
    assert.match(approved(rollup), /CHỜ CI/);
  }
});
test('cancelled, action required, startup failure and error block MERGE as red CI', () => {
  for (const rollup of [[checkRun('COMPLETED', 'CANCELLED')], [checkRun('COMPLETED', 'ACTION_REQUIRED')],
    [checkRun('COMPLETED', 'STARTUP_FAILURE')], [checkRun('COMPLETED', 'TIMED_OUT')], [statusContext('ERROR')],
    [statusContext('FAILURE')], [checkRun('COMPLETED', 'SUCCESS'), checkRun('COMPLETED', 'CANCELLED')]]) {
    assert.doesNotMatch(approved(rollup), /: MERGE/);
    assert.match(approved(rollup), /CI ĐỎ/);
  }
});
test('no check at all is not green: ask to bring in the CI workflow', () => {
  assert.doesNotMatch(approved([]), /: MERGE/);
  assert.match(approved([]), /CHƯA CÓ CI/);
});

// After fixing, the author re-requests the reviewer: wait for the re-review, do not fix again.
test('changes requested and reviewer re-requested waits for re-review', () => {
  const p = { author: { login: 'NguyenTienMinh2510' }, reviewDecision: 'CHANGES_REQUESTED' };
  assert.match(act('NguyenTienMinh2510', { ...p, reviewRequests: [{ login: 'AnhPham2710apg' }] }), /CHỜ REVIEW LẠI/);
  assert.doesNotMatch(act('NguyenTienMinh2510', { ...p, reviewRequests: [{ login: 'AnhPham2710apg' }] }), /SỬA THEO REVIEW/);
  assert.match(act('NguyenTienMinh2510', p), /SỬA THEO REVIEW.*--add-reviewer AnhPham2710apg/);
});
