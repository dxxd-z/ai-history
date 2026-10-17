#!/usr/bin/env node
/**
 * close-year.js — 把已经收束的一年写进发展全景的来源目录。
 *
 * 用法：先把 archive/years/2026.json 的 status 改成 "closed"，再运行
 *   node scripts/close-year.js 2026
 * 然后 npm run build。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function promote(year) {
  if (!year || year.status !== 'closed') {
    throw new Error('只有 status 为 closed 的年份可以收进发展全景');
  }
  if (!year.thesis || !Array.isArray(year.directions) || !Array.isArray(year.keyEvents)) {
    throw new Error('缺少年份判断、方向或重点事件');
  }
  const late = year.sinceLog && Array.isArray(year.sinceLog.items) ? year.sinceLog.items : [];
  return {
    year: year.year,
    title: year.title,
    thesis: year.thesis,
    directions: year.directions,
    keyEvents: year.keyEvents.concat(late),
    source: `archive/years/${year.year}.json`,
  };
}

function writeClosed(year, destDir = path.join(ROOT, 'history', 'closed-years')) {
  const payload = promote(year);
  fs.mkdirSync(destDir, { recursive: true });
  const dest = path.join(destDir, `${payload.year}.json`);
  fs.writeFileSync(dest, JSON.stringify(payload, null, 2) + '\n');
  return dest;
}

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    const os = require('os');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'close-year-'));
    const dest = writeClosed({
      year: 2099,
      status: 'closed',
      title: '测试年',
      thesis: '只用于验证收束格式',
      directions: [{ title: '方向', body: '说明', source: 'test' }],
      keyEvents: [{ date: '2099-01-01', title: '事件', why: '原因', source: 'test' }],
    }, dir);
    const back = JSON.parse(fs.readFileSync(dest, 'utf8'));
    if (back.year !== 2099 || back.keyEvents.length !== 1) throw new Error('收束结果不符合预期');
    let rejected = false;
    try { promote({ year: 2026, status: 'open', thesis: 'x', directions: [], keyEvents: [] }); }
    catch { rejected = true; }
    if (!rejected) throw new Error('进行中的年份不应被收束');
    console.log('close-year self-test ok');
    process.exit(0);
  }

  const yearArg = process.argv[2];
  if (!yearArg || yearArg.startsWith('--')) {
    console.error('用法：node scripts/close-year.js <年份>');
    process.exit(1);
  }
  const file = path.join(ROOT, 'archive', 'years', `${yearArg}.json`);
  const year = JSON.parse(fs.readFileSync(file, 'utf8'));
  const dest = writeClosed(year);
  console.log('已写入', path.relative(ROOT, dest));
}

module.exports = { promote, writeClosed };
