import fs from 'node:fs';
import path from 'node:path';

const PROJECT = 'E:\\黑客松\\frontend\\neighborhood-demo';
const BED_DIR = path.join(PROJECT, 'work', 'bed');
const OUT_DIR = path.join(PROJECT, 'outputs');
const BACKUP_DIR = path.join(PROJECT, '.backups');

const SNAPSHOT_SOURCES = [
  'scenes.js',
  'game.js',
  'sandbox.js',
  'main.ts',
  'index.html',
  'build.cjs',
  'game.cjs',
];

function tsLabel(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

function listSnapshots() {
  if (!fs.existsSync(BACKUP_DIR)) return [];
  return fs
    .readdirSync(BACKUP_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name.startsWith('snap-'))
    .map((e) => {
      const dir = path.join(BACKUP_DIR, e.name);
      let meta = { name: e.name, reason: '', time: '' };
      try {
        meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
      } catch {
        // ignore
      }
      return { dir, ...meta };
    })
    .sort((a, b) => b.name.localeCompare(a.name)); // newest first
}

const snaps = listSnapshots();
const arg = process.argv[2];

if (!arg || arg === 'list') {
  if (snaps.length === 0) {
    console.log('暂无存档。请先启动 node E:\\黑客松\\tools\\serve-game.mjs');
    process.exit(0);
  }
  console.log('\n可用回档列表（编号 1 为最新，越大越早）：\n');
  snaps.forEach((s, i) => {
    const mb = s.homeBytes ? `${(s.homeBytes / (1024 * 1024)).toFixed(1)} MB` : '';
    console.log(`  [${i + 1}] ${s.name}   (${s.time || ''}  触发: ${s.reason || '-'}  ${mb})`);
  });
  console.log('\n回档示例：node E:\\黑客松\\tools\\rollback.mjs 2\n');
  process.exit(0);
}

let target = null;
if (/^\d+$/.test(arg)) {
  const idx = Number(arg) - 1;
  target = snaps[idx];
} else {
  target = snaps.find((s) => s.name === arg || s.name.includes(arg));
}

if (!target) {
  console.error(`找不到存档: ${arg}。运行不带参数的 rollback.mjs 查看可用编号。`);
  process.exit(1);
}

// Safety backup of current state before overwriting
const safetyName = `snap-${tsLabel()}-before_rollback`;
const safetyDir = path.join(BACKUP_DIR, safetyName);
fs.mkdirSync(path.join(safetyDir, 'src'), { recursive: true });
for (const f of SNAPSHOT_SOURCES) {
  const p = path.join(BED_DIR, f);
  if (fs.existsSync(p)) fs.copyFileSync(p, path.join(safetyDir, 'src', f));
}
const curHome = path.join(OUT_DIR, 'home.html');
if (fs.existsSync(curHome)) fs.copyFileSync(curHome, path.join(safetyDir, 'home.html'));
fs.writeFileSync(
  path.join(safetyDir, 'meta.json'),
  JSON.stringify({ name: safetyName, reason: `before_rollback_to_${target.name}`, time: new Date().toISOString() }, null, 2),
  'utf8'
);

// Restore sources + home.html
const srcDir = path.join(target.dir, 'src');
let restoredCount = 0;
if (fs.existsSync(srcDir)) {
  for (const f of fs.readdirSync(srcDir)) {
    fs.copyFileSync(path.join(srcDir, f), path.join(BED_DIR, f));
    restoredCount++;
  }
}
const snapHome = path.join(target.dir, 'home.html');
if (fs.existsSync(snapHome)) {
  fs.copyFileSync(snapHome, curHome);
}

console.log(`已安全备份当前现场至: ${safetyName}`);
console.log(`已成功回档到: ${target.name}（恢复 ${restoredCount} 个源码文件 + outputs/home.html）`);
console.log('直接刷新 http://localhost:5175/ 即可看到回档后的版本！');
