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
  assert.match(act('TruongSn', { ...me, reviewDecision: 'APPROVED' }), /MERGE/);
  assert.match(act('TruongSn', { ...me, reviewDecision: 'CHANGES_REQUESTED' }), /SỬA THEO REVIEW/);
  assert.match(act('TruongSn', { ...me, reviewDecision: 'APPROVED', statusCheckRollup: [{ conclusion: 'FAILURE' }] }), /CI ĐỎ/);
});
test('own PR with no reviewer names the right reviewer', () => {
  assert.match(act('AnhPham2710apg', { author: { login: 'AnhPham2710apg' } }), /--add-reviewer TruongSn/);
});
