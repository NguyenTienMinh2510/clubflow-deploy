// Lists what the signed-in member must do next on open pull requests:
// review, fix after review, fix CI, merge, or ask for a reviewer.
// Run by hand (`node scripts/next-steps.mjs`) or as a Claude Code / Codex hook
// (`--hook`, event JSON on stdin):
// SessionStart always, PostToolUse only after `git push` or `gh pr ...`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Review pairs from CLAUDE.md → Git: key reviews the PRs of value.
const REVIEWS = {
  TruongSn: 'AnhPham2710apg', // Sơn reviews Anh
  NguyenTienMinh2510: 'TruongSn', // Minh reviews Sơn
  AnhPham2710apg: 'NguyenTienMinh2510', // Anh reviews Minh
};

const gh = (...args) =>
  execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 10000 }).trim();

// statusCheckRollup mixes CheckRun ({status, conclusion}) and legacy
// StatusContext ({state}). Only these completed results count as green.
const GREEN = new Set(['SUCCESS', 'NEUTRAL', 'SKIPPED']);
const WAITING = new Set(['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED']);

// 'none' (no check reported), 'pending', 'red' (any failed, cancelled, ...) or 'green'.
export function ciState(rollup) {
  if (!rollup.length) return 'none';
  let pending = false;
  for (const c of rollup) {
    const result = c.status && c.status !== 'COMPLETED' ? 'IN_PROGRESS' : (c.conclusion ?? c.state);
    if (WAITING.has(result)) pending = true;
    else if (!GREEN.has(result)) return 'red';
  }
  return pending ? 'pending' : 'green';
}

export function nextSteps(me, prs) {
  const lines = [];
  const reviewer = Object.keys(REVIEWS).find((k) => REVIEWS[k] === me);
  for (const pr of prs) {
    if (pr.isDraft) continue;
    const tag = `#${pr.number} ${pr.title}`;
    const mine = pr.author.login === me;
    const myReview = pr.latestReviews.find((r) => r.author.login === me);
    const asked = pr.reviewRequests.some((r) => r.login === me);
    const ci = ciState(pr.statusCheckRollup);
    if (!mine && (pr.author.login === REVIEWS[me] || asked) && (!myReview || asked)) {
      lines.push(`- ${tag}: REVIEW. \`gh pr diff ${pr.number}\`, rồi \`gh pr review ${pr.number} --approve\` hoặc \`--request-changes -b "<lý do>"\`.`);
    }
    if (!mine) continue;
    if (ci === 'red') {
      lines.push(`- ${tag}: CI ĐỎ (lỗi, bị huỷ hoặc cần thao tác). Sửa gate trước, không merge. \`gh pr checks ${pr.number}\`.`);
    } else if (pr.reviewDecision === 'CHANGES_REQUESTED' && pr.reviewRequests.length) {
      // The author re-requested review after the fix: the next move is the reviewer's.
      const who = pr.reviewRequests.map((r) => r.login ?? r.name).join(', ');
      lines.push(`- ${tag}: CHỜ REVIEW LẠI (${who}). Đã sửa và yêu cầu review lại; chưa merge.`);
    } else if (pr.reviewDecision === 'CHANGES_REQUESTED') {
      const again = reviewer ? ` rồi \`gh pr edit ${pr.number} --add-reviewer ${reviewer}\` để xin review lại` : '';
      lines.push(`- ${tag}: SỬA THEO REVIEW. \`gh pr view ${pr.number} --comments\`, sửa, push, trả lời từng comment${again}.`);
    } else if (pr.reviewDecision === 'APPROVED' && pr.mergeable === 'MERGEABLE') {
      if (ci === 'green') lines.push(`- ${tag}: MERGE. \`gh pr merge ${pr.number} --merge --delete-branch\`.`);
      else if (ci === 'pending') lines.push(`- ${tag}: CHỜ CI chạy xong rồi mới merge. \`gh pr checks ${pr.number} --watch\`.`);
      // No check at all: the branch predates .github/workflows/ci.yml, so CI never ran on it.
      else lines.push(`- ${tag}: CHƯA CÓ CI, chưa merge. \`git merge origin/main\` trên nhánh rồi push để CI chạy.`);
    } else if (!pr.reviewRequests.length && !pr.latestReviews.length && reviewer) {
      lines.push(`- ${tag}: CHƯA CÓ REVIEWER. \`gh pr edit ${pr.number} --add-reviewer ${reviewer}\`.`);
    } else if (pr.mergeable === 'CONFLICTING') {
      lines.push(`- ${tag}: XUNG ĐỘT với main. \`git merge origin/main\` trên nhánh, không ép; hỏi Minh nếu khó.`);
    }
  }
  return lines;
}

function main() {
  let input = {};
  if (process.argv.includes('--hook')) {
    try {
      input = JSON.parse(readFileSync(0, 'utf8') || '{}');
    } catch {}
  }
  if (input.hook_event_name === 'PostToolUse') {
    const cmd = String(input.tool_input?.command ?? '');
    // command may be a string or an argv array (joined with commas)
    if (!/git\W+push|gh\W+pr\W+(create|merge|review|edit)/.test(cmd)) return;
  }
  let me, prs;
  try {
    me = gh('api', 'user', '--jq', '.login');
    prs = JSON.parse(gh('pr', 'list', '--state', 'open', '--limit', '50', '--json',
      'number,title,author,isDraft,reviewDecision,mergeable,statusCheckRollup,reviewRequests,latestReviews'));
  } catch {
    return; // no gh, not signed in or offline: stay silent
  }
  const lines = nextSteps(me, prs);
  const text = `Việc tiếp theo trên GitHub (${me}):\n${lines.length ? lines.join('\n') : '- Không có PR chờ bạn.'}`;
  if (!input.hook_event_name) return console.log(text);
  console.log(JSON.stringify({
    systemMessage: text,
    hookSpecificOutput: {
      hookEventName: input.hook_event_name,
      additionalContext: `${text}\nNhắc người dùng các việc này (giữ nguyên lệnh) ở đầu câu trả lời tiếp theo.`,
    },
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
