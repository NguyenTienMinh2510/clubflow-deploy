// Runs .githooks/pre-commit in a throwaway repository with synthetic values.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const HOOK = resolve('.githooks/pre-commit');
// Built at runtime so this file never holds a key-like string itself.
const FAKE_KEY = 'sk' + '-' + 'synthetic0'.repeat(3);
const FAKE_DB = 'postgres' + '://clubflow:' + 'not-a-real-pw' + '@localhost/clubflow';

function runHook(files) {
  const dir = mkdtempSync(join(tmpdir(), 'clubflow-hook-'));
  try {
    const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
    git('init', '-q', '-b', 'test-branch');
    for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
    git('add', '.');
    const env = { ...process.env };
    for (const k of ['CLAUDECODE', 'AI_AGENT', 'CODEX_SANDBOX', 'CODEX_THREAD_ID', 'ANTIGRAVITY_AGENT', 'ORCA_AGENT_LAUNCH']) delete env[k];
    return spawnSync('sh', [HOOK], { cwd: dir, env, encoding: 'utf8' });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('a staged API key is refused without printing the key', () => {
  const r = runHook({ 'config.js': `const key = "${FAKE_KEY}";\n` });
  assert.notEqual(r.status, 0);
  assert.ok(!(r.stdout + r.stderr).includes(FAKE_KEY), 'hook output must not contain the key');
  assert.match(r.stderr, /config\.js:1/);
});

test('a DB URL with a password is refused without printing the password', () => {
  const r = runHook({ 'db.js': `\n\nexport const url = "${FAKE_DB}";\n` });
  assert.notEqual(r.status, 0);
  assert.ok(!(r.stdout + r.stderr).includes('not-a-real-pw'), 'hook output must not contain the password');
  assert.match(r.stderr, /db\.js:3/);
});

test('ordinary code passes', () => {
  assert.equal(runHook({ 'app.js': 'const secret = process.env.JWT_SECRET;\n' }).status, 0);
});

// Check 5 (#106, #169). Built at runtime so this test file does not trip the check itself.
const dot = (m) => 'test.' + m;
test('a placeholder, .skip, .only or todo in a staged test is refused', () => {
  const blocked = {
    'skip call': `${dot('skip')}('case', () => {});\n`,
    'only call': `${dot('only')}('case', () => {});\n`,
    'skip with a space': `${dot('skip')} ('case', () => {});\n`,
    'only with a space': `${dot('only')}\t('case', () => {});\n`,
    'only option': `test('case', { ${'only'}: true }, () => {});\n`,
    'todo option': `test('case', { ${'todo'}: 'later' }, () => {});\n`,
    'assert.fail waiting for a value': `assert.fail('${'pend' + 'ing'} assertion');\n`,
  };
  for (const [name, text] of Object.entries(blocked)) {
    const r = runHook({ 'probe.test.js': text });
    assert.notEqual(r.status, 0, `${name} must be refused`);
    assert.match(r.stderr, /probe\.test\.js:1/, name);
  }
});

test('real assertions, a timeout guard and the word skip in a string pass', () => {
  const allowed = {
    'real assertion': "assert.equal(res.status, 400);\n",
    'timeout guard': "setTimeout(() => assert.fail('the save did not finish in 5 s'), 5000);\n",
    'skip in a string': "assert.match(reason, /skip this slot/);\n",
  };
  for (const [name, text] of Object.entries(allowed)) {
    assert.equal(runHook({ 'probe.test.js': text }).status, 0, `${name} must pass`);
  }
});
