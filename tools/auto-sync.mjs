import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOG_FILE = path.join(ROOT, '.auto_push.log');
const STOP_FILE = path.join(ROOT, 'STOP_SYNC');
const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB guard for GitHub

const args = process.argv.slice(2);
const runOnce = args.includes('--once');
const intervalIdx = args.indexOf('--interval');
const INTERVAL_SEC = intervalIdx >= 0 && Number(args[intervalIdx + 1]) > 0 ? Number(args[intervalIdx + 1]) : 300;

function nowStr() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function log(msg) {
  const line = `[${nowStr()}] ${msg}`;
  console.log(line);
  try {
    appendFileSync(LOG_FILE, line + '\n', 'utf8');
  } catch {
    // ignore log write errors
  }
}

function detectWindowsProxy() {
  try {
    const ps = `$p = Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings' -ErrorAction SilentlyContinue; if ($p.ProxyEnable -eq 1 -and $p.ProxyServer) { $p.ProxyServer }`;
    const out = execFileSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8', timeout: 5000 }).trim();
    if (!out) return null;
    if (out.startsWith('http://') || out.startsWith('https://')) return out;
    if (/^[\w.-]+:\d+$/.test(out)) return `http://${out}`;
    const m = out.match(/https=([^\s;]+)/i) || out.match(/http=([^\s;]+)/i);
    if (m) return m[1].startsWith('http') ? m[1] : `http://${m[1]}`;
  } catch {
    // ignore proxy detection errors
  }
  return null;
}

function git(gitArgs, useProxy = false) {
  const env = { ...process.env };
  if (useProxy) {
    const proxy = detectWindowsProxy();
    if (proxy) {
      env.HTTP_PROXY = proxy;
      env.HTTPS_PROXY = proxy;
      env.http_proxy = proxy;
      env.https_proxy = proxy;
    }
  }
  return spawnSync('git', gitArgs, {
    cwd: ROOT,
    env,
    encoding: 'utf8',
    timeout: 60000,
  });
}

function findOversizedChanges(statusLines) {
  const big = [];
  for (const line of statusLines) {
    // porcelain format: XY path (or XY old -> new)
    let rel = line.slice(3).trim();
    if (rel.includes(' -> ')) rel = rel.split(' -> ').pop().trim();
    if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1);
    const full = path.join(ROOT, rel);
    try {
      if (existsSync(full)) {
        const st = statSync(full);
        if (st.isFile() && st.size > MAX_FILE_BYTES) {
          big.push(`${rel} (${(st.size / (1024 * 1024)).toFixed(1)} MB)`);
        }
      }
    } catch {
      // ignore stat errors
    }
  }
  return big;
}

let busy = false;

function syncOnce() {
  if (busy) return;
  if (existsSync(STOP_FILE)) {
    log('STOP_SYNC detected. Exiting auto-sync daemon.');
    process.exit(0);
  }
  busy = true;
  try {
    // Skip if another git operation (rebase/merge) is in progress
    if (
      existsSync(path.join(ROOT, '.git', 'rebase-merge')) ||
      existsSync(path.join(ROOT, '.git', 'rebase-apply')) ||
      existsSync(path.join(ROOT, '.git', 'MERGE_HEAD'))
    ) {
      log('SKIP: git merge/rebase already in progress.');
      return;
    }

    const st = git(['-c', 'core.quotepath=false', 'status', '--porcelain', '-uall']);
    if (st.status !== 0) {
      log(`ERROR: git status failed: ${(st.stderr || '').trim()}`);
      return;
    }

    const lines = (st.stdout || '')
      .split(/\r?\n/)
      .map((l) => l.trimEnd())
      .filter(Boolean);

    let committed = false;
    if (lines.length > 0) {
      const big = findOversizedChanges(lines);
      if (big.length > 0) {
        log(`SKIP: oversized file(s) > 50MB detected: ${big.join(', ')}`);
        return;
      }

      const add = git(['add', '-A']);
      if (add.status !== 0) {
        log(`ERROR: git add failed: ${(add.stderr || '').trim()}`);
        return;
      }

      const msg = `chore(auto-sync): ${nowStr().slice(0, 16)} (${lines.length} file${lines.length > 1 ? 's' : ''})`;
      const commit = git(['commit', '-m', msg]);
      if (commit.status !== 0) {
        const out = `${commit.stdout || ''} ${commit.stderr || ''}`.trim();
        if (!out.includes('nothing to commit')) {
          log(`ERROR: git commit failed: ${out}`);
          return;
        }
      } else {
        committed = true;
        log(`COMMITTED: ${msg}`);
      }
    }

    // Check if local branch is ahead of origin/main
    const aheadRes = git(['rev-list', '--count', 'origin/main..HEAD']);
    const aheadCount = Number((aheadRes.stdout || '0').trim()) || 0;

    if (!committed && aheadCount === 0) {
      log('NO_CHANGES: working tree clean and in sync.');
      return;
    }

    // Pull --rebase before pushing to avoid overwriting teammate commits
    const pull = git(['pull', '--rebase', 'origin', 'main'], true);
    if (pull.status !== 0) {
      const err = `${pull.stdout || ''} ${pull.stderr || ''}`.trim();
      if (
        existsSync(path.join(ROOT, '.git', 'rebase-merge')) ||
        existsSync(path.join(ROOT, '.git', 'rebase-apply'))
      ) {
        git(['rebase', '--abort']);
        log(`CONFLICT: pull --rebase hit conflict and was safely aborted. Resolve manually. Details: ${err}`);
      } else {
        log(`WARN: pull --rebase failed (will retry next cycle): ${err}`);
      }
      return;
    }

    const push = git(['push', 'origin', 'main'], true);
    if (push.status !== 0) {
      log(`WARN: git push failed (will retry next cycle): ${(push.stderr || push.stdout || '').trim()}`);
      return;
    }

    const sha = (git(['rev-parse', '--short', 'HEAD']).stdout || '').trim();
    log(`PUSHED: origin/main -> ${sha}`);
  } finally {
    busy = false;
  }
}

if (runOnce) {
  syncOnce();
} else {
  log(`START: auto-sync daemon watching ${ROOT} every ${INTERVAL_SEC}s.`);
  syncOnce();
  setInterval(syncOnce, INTERVAL_SEC * 1000);
}
