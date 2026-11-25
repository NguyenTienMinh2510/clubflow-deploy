// Runs the lecturer checker unchanged against a fresh, explicitly assembled candidate.
// Default: current main's shared source + S3. Set S3_CAMPAIGN_REF to a pinned A3 commit to test integration.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { startS3 } from './s3-harness.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const mock = await startS3();
try {
  console.log(`Temporary S3 assembly; A3 source: ${process.env.S3_CAMPAIGN_REF || 'working-tree shared server (no unmerged A3)'}; ${mock.base}`);
  const output = path.join(mock.directory, 'contracts.json');
  let stdout = '';
  const checker = spawn(process.execPath, [path.join(root, 'tools/contract-check.mjs'), '--base', mock.base,
    '--repo', root, ...(process.argv.includes('--strict-values') ? ['--strict-values'] : []), '--json', output], { cwd: root, windowsHide: true });
  checker.stdout.on('data', (data) => { stdout += data; });
  checker.stderr.pipe(process.stderr);
  const code = await new Promise((resolve) => checker.once('exit', resolve));
  console.log(stdout.split(/\r?\n/u).slice(-5).join('\n'));
  if (fs.existsSync(output)) {
    const report = JSON.parse(fs.readFileSync(output, 'utf8'));
    const files = {};
    for (const example of report.examples) {
      const file = example.where.split(':')[0];
      files[file] ??= { passed: 0, total: 0 };
      files[file].total++;
      if (example.ok) files[file].passed++;
    }
    const failures = report.examples.filter((e) => !e.ok);
    console.log(JSON.stringify({ files, failureCount: failures.length,
      failures: process.argv.includes('--verbose') ? failures : failures.slice(0, 5), fails: report.fails }, null, 2));
  }
  const lines = mock.logs().trim().split(/\r?\n/u);
  console.log(`Request log: ${lines.length - 1} entries; unexpected 500: ${lines.filter((l) => / 500$/u.test(l)).length}.`);
  console.log(lines.slice(-12).join('\n'));
  if (mock.errors()) console.error(mock.errors());
  process.exitCode = code;
} finally { await mock.stop(); }
