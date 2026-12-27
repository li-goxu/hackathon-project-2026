import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const PORT = Number(process.env.PORT || 5175);
const PROJECT = 'E:\\黑客松\\frontend\\neighborhood-demo';
const BED_DIR = path.join(PROJECT, 'work', 'bed');
const OUT_DIR = path.join(PROJECT, 'outputs');
const BACKUP_DIR = path.join(PROJECT, '.backups');
const LOG_FILE = path.join(BACKUP_DIR, 'watcher.log');
const MAX_SNAPSHOTS = 30;

const FAST_FILES = new Set(['scenes.js', 'game.js', 'sandbox.js', 'walking.json', '203.html', 'game.cjs']);
const FULL_FILES = new Set(['main.ts', 'index.html', 'assets.ts', 'build.cjs']);
const SNAPSHOT_SOURCES = [
  'scenes.js',
  'game.js',
  'sandbox.js',
  'main.ts',
  'index.html',
  'build.cjs',
  'game.cjs',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.json': 'application/json; charset=utf-8',
};

fs.mkdirSync(BACKUP_DIR, { recursive: true });

function tsLabel(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function nowPretty(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function log(msg) {
  const line = `[${nowPretty()}] ${msg}`;
  console.log(line);
  try {
    fs.appendFileSync(LOG_FILE, line + '\n', 'utf8');
  } catch {
    // ignore
  }
}

function pruneSnapshots() {
  const dirs = fs
    .readdirSync(BACKUP_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('snap-'))
    .map((e) => e.name)
    .sort(); // oldest first
  while (dirs.length > MAX_SNAPSHOTS) {
    const oldest = dirs.shift();
    try {
      fs.rmSync(path.join(BACKUP_DIR, oldest), { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

function createSnapshot(reason) {
  const safeReason = reason.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 32);
  const name = `snap-${tsLabel()}-${safeReason}`;
  const dir = path.join(BACKUP_DIR, name);
  const srcDir = path.join(dir, 'src');
  fs.mkdirSync(srcDir, { recursive: true });

  for (const f of SNAPSHOT_SOURCES) {
    const p = path.join(BED_DIR, f);
    if (fs.existsSync(p)) {
      fs.copyFileSync(p, path.join(srcDir, f));
    }
  }
  const homeHtml = path.join(OUT_DIR, 'home.html');
  if (fs.existsSync(homeHtml)) {
    fs.copyFileSync(homeHtml, path.join(dir, 'home.html'));
  }
  fs.writeFileSync(
    path.join(dir, 'meta.json'),
    JSON.stringify({ name, reason, time: nowPretty(), homeBytes: fs.existsSync(homeHtml) ? fs.statSync(homeHtml).size : 0 }, null, 2),
    'utf8'
  );
  pruneSnapshots();
  log(`SNAPSHOT saved: ${name}`);
  return name;
}

let building = false;
let pendingReasons = new Set();
let pendingNeedsFull = false;
let debounceTimer = null;
let lastBuildStatus = { ok: true, time: nowPretty(), message: 'init', lastSnapshot: '' };

function runBuild() {
  if (building) return;
  const reasons = Array.from(pendingReasons);
  const needFull = pendingNeedsFull;
  pendingReasons.clear();
  pendingNeedsFull = false;

  if (reasons.length === 0) return;
  building = true;
  const reasonTag = reasons.join('+');

  try {
    // Preserve previous home.html in case build fails mid-write
    const homePath = path.join(OUT_DIR, 'home.html');
    const prevHomeBackup = path.join(BACKUP_DIR, '.prev-home.html');
    if (fs.existsSync(homePath)) {
      fs.copyFileSync(homePath, prevHomeBackup);
    }

    if (needFull) {
      if (fs.existsSync(path.join(BED_DIR, 'node_modules'))) {
        log(`BUILD (full): running node build.cjs (triggered by ${reasonTag})...`);
        const b = spawnSync('node', ['build.cjs'], { cwd: BED_DIR, encoding: 'utf8', timeout: 60000 });
        if (b.status !== 0) {
          const err = (b.stderr || b.stdout || 'build.cjs failed').trim();
          log(`ERROR build.cjs failed: ${err}`);
          lastBuildStatus = { ok: false, time: nowPretty(), message: err, lastSnapshot: lastBuildStatus.lastSnapshot };
          return;
        }
      } else {
        log(`WARN: ${reasonTag} changed, but work/bed/node_modules is not installed yet (run npm install once to rebuild 203.html). Skipping build.cjs and running game.cjs...`);
      }
    }

    log(`SYNTH: running node game.cjs (triggered by ${reasonTag})...`);
    let g = spawnSync('node', ['game.cjs'], { cwd: BED_DIR, encoding: 'utf8', timeout: 60000 });
    if (g.status !== 0 && /EBUSY|EPERM|EACCES|UNKNOWN.*open/i.test(g.stderr || '')) {
      log(`WARN: outputs/home.html temporarily locked, retrying in 1.5s...`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1500);
      g = spawnSync('node', ['game.cjs'], { cwd: BED_DIR, encoding: 'utf8', timeout: 60000 });
    }
    if (g.status !== 0) {
      const err = (g.stderr || g.stdout || 'game.cjs failed').trim();
      log(`ERROR game.cjs failed: ${err}`);
      try {
        if (fs.existsSync(prevHomeBackup)) {
          fs.copyFileSync(prevHomeBackup, homePath);
          log('RESTORED previous good outputs/home.html automatically.');
        }
      } catch (restoreErr) {
        log(`WARN: could not restore home.html (file still locked): ${restoreErr.message}`);
      }
      lastBuildStatus = { ok: false, time: nowPretty(), message: err, lastSnapshot: lastBuildStatus.lastSnapshot };
      return;
    }

    const snap = createSnapshot(reasonTag);
    lastBuildStatus = { ok: true, time: nowPretty(), message: `Rebuilt after ${reasonTag}`, lastSnapshot: snap };
    log(`READY: outputs/home.html updated! Refresh browser to see changes.`);
  } finally {
    building = false;
    if (pendingReasons.size > 0) {
      scheduleBuild();
    }
  }
}

function scheduleBuild() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    runBuild();
  }, 800);
}

// Track mtimes to avoid spurious duplicate fs.watch events (especially over SMB share!)
const mtimes = new Map();
function recordInitialMtimes() {
  for (const f of [...FAST_FILES, ...FULL_FILES]) {
    const p = path.join(BED_DIR, f);
    if (fs.existsSync(p)) {
      mtimes.set(f, fs.statSync(p).mtimeMs);
    }
  }
}

function checkChangedFiles() {
  let triggered = false;
  for (const f of [...FAST_FILES, ...FULL_FILES]) {
    const p = path.join(BED_DIR, f);
    if (!fs.existsSync(p)) continue;
    try {
      const mt = fs.statSync(p).mtimeMs;
      const prev = mtimes.get(f);
      if (prev !== undefined && Math.abs(mt - prev) > 50) {
        mtimes.set(f, mt);
        pendingReasons.add(f);
        if (FULL_FILES.has(f)) pendingNeedsFull = true;
        triggered = true;
      } else if (prev === undefined) {
        mtimes.set(f, mt);
      }
    } catch {
      // file might be mid-save over SMB; retry next tick
    }
  }
  if (triggered) {
    scheduleBuild();
  }
}

recordInitialMtimes();
// Create baseline snapshot on startup if none exists yet (or always take an init safety snapshot)
lastBuildStatus.lastSnapshot = createSnapshot('init');

// Use both fs.watch and 1.5s stat polling so SMB remote edits from roommate ALWAYS trigger reliably!
try {
  fs.watch(BED_DIR, (_event, filename) => {
    if (!filename) return;
    if (FAST_FILES.has(filename) || FULL_FILES.has(filename)) {
      checkChangedFiles();
    }
  });
} catch (e) {
  log(`WARN fs.watch unavailable, using polling fallback: ${e.message}`);
}
setInterval(checkChangedFiles, 1500);

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath === '/__status') {
    const snaps = fs
      .readdirSync(BACKUP_DIR, { withFileTypes: true })
      .filter((e) => e.isDirectory() && e.name.startsWith('snap-'))
      .map((e) => e.name)
      .sort()
      .reverse();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ building, lastBuildStatus, snapshotCount: snaps.length, latestSnapshots: snaps.slice(0, 10) }, null, 2));
    return;
  }

  const rel = urlPath === '/' ? 'home.html' : urlPath.replace(/^\/+/, '');
  const full = path.resolve(OUT_DIR, rel);
  if (!full.startsWith(path.resolve(OUT_DIR)) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }
  const ext = path.extname(full).toLowerCase();
  const stat = fs.statSync(full);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(full).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  log(`SERVER READY: http://localhost:${PORT}/  |  http://192.168.184.101:${PORT}/`);
  log(`WATCHING: ${BED_DIR} (auto-build + auto-snapshot enabled, max ${MAX_SNAPSHOTS} snapshots)`);
});
