// PreToolUse hook (Bash): run `npm run guard` before any `git push` and block the push when it is red.
// Fails open on its own errors (exit 0), so a broken hook never stops the studio; exit 2 only for a red guard.
import { execFileSync } from 'node:child_process';

let input = '';
try {
  for await (const chunk of process.stdin) input += chunk;
  const cmd = JSON.parse(input)?.tool_input?.command ?? '';
  if (!/\bgit\b[^|;&\n]*\bpush\b/.test(cmd)) process.exit(0);
  const cwd = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  execFileSync('node', ['scripts/guard.mjs'], { cwd, stdio: 'pipe', timeout: 30000 });
  process.exit(0);
} catch (err) {
  if (err?.status > 0 && err.stdout !== undefined) {
    process.stderr.write('Push blockiert: npm run guard ist rot (SECURITY.md). Behebe den Befund, dann erneut pushen.\n'
      + String(err.stdout || '').slice(-1500) + String(err.stderr || '').slice(-1500));
    process.exit(2);
  }
  process.exit(0);
}
