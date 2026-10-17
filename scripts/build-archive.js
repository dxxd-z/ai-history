#!/usr/bin/env node
/**
 * build-archive.js — 由 archive/ 下的 JSON 生成年内发展、公司档案、产品档案。
 *
 * 新增一年、一家公司或一个产品：加一个 JSON，再运行 npm run build。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ARCHIVE = path.join(ROOT, 'archive');

const NAV = [
  { href: 'ai-history.html', label: '发展全景' },
  { href: 'year/index.html', label: '年内发展' },
  { href: 'companies/index.html', label: '公司档案' },
  { href: 'products/index.html', label: '产品档案' },
];

function readJsonDir(rel) {
  const dir = path.join(ARCHIVE, rel);
  return fs.readdirSync(dir)
    .filter(name => name.endsWith('.json'))
    .sort()
    .map(name => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')));
}

function esc(value) {
  return String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function pending(item) {
  return item.pending ? '<span class="pending">待核</span>' : '';
}

function shell({ title, base, current, kicker, heading, lede, body }) {
  const nav = NAV.map(item => {
    const here = item.href === current ? ' aria-current="page"' : '';
    return `<a href="${esc(base + item.href)}"${here}>${item.label}</a>`;
  }).join('');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<style>
:root{--bg:#f7f6f2;--bg2:#f0eee7;--card:#fffefa;--line:#dedbd2;--tx:#242c29;--tx2:#515e57;--tx3:#69716a;--acc:#a9472c;--deep:#253f35;--mono:'SF Mono',Menlo,Consolas,monospace}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--tx);font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;line-height:1.75;-webkit-font-smoothing:antialiased}
a{color:var(--acc);text-decoration:none}
a:hover{text-decoration:underline}
a:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.wrap{max-width:880px;margin:0 auto;padding:0 28px 80px}
.masthead{display:flex;justify-content:space-between;gap:16px;align-items:center;padding:24px 0 12px;border-bottom:1px solid var(--line)}
.brand{display:flex;align-items:center;gap:12px;color:var(--tx);font-weight:650}
.brandmark{background:var(--deep);color:var(--card);padding:3px 10px;border-radius:6px;font:600 1rem/1.6 var(--mono)}
.sitenav{display:flex;gap:18px;flex-wrap:wrap;padding:14px 0 8px;font-size:.84rem}
.sitenav a{color:var(--tx2)}
.sitenav a[aria-current="page"]{color:var(--acc);font-weight:650;text-decoration:none}
.hero{padding:36px 0 12px}
.eyebrow{font-size:.72rem;letter-spacing:.13em;color:var(--acc);font-weight:650;margin-bottom:12px}
h1{font-size:clamp(1.8rem,4vw,2.6rem);font-weight:650;letter-spacing:-.03em;line-height:1.3;margin-bottom:12px}
h2{font-size:1.15rem;font-weight:650;margin:32px 0 12px}
.sub,.note{color:var(--tx2);font-size:.95rem}
.note{font-size:.84rem;margin-top:8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin:12px 0}
.card h3{font-size:1rem;line-height:1.5}
.meta{font:.75rem var(--mono);color:var(--tx3);margin-bottom:6px}
.pending{display:inline-block;margin-left:8px;font-size:.68rem;letter-spacing:.04em;color:var(--acc);border:1px solid var(--acc);border-radius:99px;padding:0 6px;vertical-align:2px}
.src{display:block;margin-top:8px;font:.72rem var(--mono);color:var(--tx3)}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.chips span{border:1px solid var(--line);border-radius:99px;padding:4px 10px;font-size:.78rem;color:var(--tx2)}
.entry{display:block;color:inherit;border-top:1px solid var(--line);padding:20px 0}
.entry:hover h2{color:var(--acc)}
.entry h2{margin:0 0 4px;font-size:1.15rem}
.entry p{color:var(--tx2);font-size:.88rem}
footer{margin-top:36px;color:var(--tx3);font-size:.75rem}
@media(max-width:640px){.wrap{padding:0 20px 56px}.sitenav{gap:12px}}
</style>
</head>
<body>
<div class="wrap">
<header class="masthead">
  <a class="brand" href="${esc(base)}index.html"><span class="brandmark">AI</span><span>发展学习档案</span></a>
</header>
<nav class="sitenav" aria-label="档案分区">${nav}</nav>
<section class="hero">
  <p class="eyebrow">${esc(kicker)}</p>
  <h1>${heading}</h1>
  <p class="sub">${lede}</p>
</section>
${body}
<footer>条目回到本档案已有来源。标成待核的句子，引用前再核对。</footer>
</div>
</body>
</html>
`;
}

function writePage(rel, html) {
  const dest = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}

function eventCard(item) {
  return `<article class="card">
  <p class="meta">${esc(item.date)}${pending(item)}</p>
  <h3>${esc(item.title || item.name)}</h3>
  <p>${esc(item.why || item.note || item.what || '')}</p>
  ${item.what && item.why ? `<p class="note">${esc(item.what)}</p>` : ''}
  <span class="src">${esc(item.source || '')}</span>
</article>`;
}

function yearPage(year) {
  const open = year.status === 'open';
  const directions = year.directions.map(item => `<article class="card"><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p><span class="src">${esc(item.source)}</span></article>`).join('');
  const quarters = year.quarters.map(item => `<article class="card"><p class="meta">${esc(item.id)}</p><h3>${esc(item.name)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const events = year.keyEvents.map(eventCard).join('');
  const rollover = open
    ? `<section class="card"><h3>这一年还没收进全景结论</h3><p>发展全景仍会收录这一年的事件时间线。方向、重点和判断先写在本页，地址固定为 <code>year/${year.year}.html</code>。年终把本文件的 <code>status</code> 改成 <code>closed</code>，再运行 <code>node scripts/close-year.js ${year.year}</code>，然后 <code>npm run build</code>。脚本会把本页的判断写进 <code>history/closed-years/</code>，发展全景下次生成时放进「已收束的年度」，并链回这一页。</p><p class="note">未改成 closed 就运行，脚本会拒绝写入，避免把还在变化的一年说成已经收束。新的一年开始后，年内发展首页会改指新的一年，这一页仍保留。</p></section>`
    : `<section class="card"><h3>这一年已经收束</h3><p>结论应已写入发展全景的「已收束的年度」。新的一年请在 <code>archive/years/</code> 新建文件。</p></section>`;
  return shell({
    title: `${year.year} 年内发展 · AI 发展学习档案`,
    base: '../',
    current: 'year/index.html',
    kicker: open ? `YEAR IN PROGRESS · 截至 ${year.asOf}` : `YEAR CLOSED · ${year.year}`,
    heading: esc(year.title),
    lede: esc(year.thesis),
    body: `<p class="note">${esc(year.coverage)} · 来源 ${esc(year.source)} · <a href="../${esc(year.fullLog)}">完整事件档</a></p>
<h2>这一年要盯住的方向</h2>${directions}
<h2>三个季度</h2>${quarters}
<h2>重点事件</h2>${events}
<h2>跨年之后</h2>${rollover}`,
  });
}

function companyPage(company) {
  const decisions = company.decisions.map(eventCard).join('');
  const people = (company.people || []).map(person => `<article class="card"><p class="meta">${esc(person.role)}${pending(person)}</p><h3>${esc(person.name)}</h3><p>${esc(person.note)}</p><span class="src">${esc(person.source)}</span></article>`).join('');
  const chips = company.focus.map(item => `<span>${esc(item)}</span>`).join('');
  return shell({
    title: `${company.name} · 公司档案`,
    base: '../',
    current: 'companies/index.html',
    kicker: 'COMPANY',
    heading: esc(company.name),
    lede: esc(company.summary),
    body: `<div class="chips">${chips}</div>
<h2>关键决策</h2>${decisions}
<h2>档案里已经写明的人</h2>
<p class="note">这里不是完整简历。只记录本档案写过的身份和场合，没写到的经历不补。</p>
${people}`,
  });
}

function productPage(product) {
  const versions = product.versions.map(item => eventCard({ ...item, title: item.name })).join('');
  const people = (product.people || []).map(person => `<article class="card"><p class="meta">${esc(person.role)}${pending(person)}</p><h3>${esc(person.name)}</h3><p>${esc(person.note)}</p><span class="src">${esc(person.source)}</span></article>`).join('');
  const detail = (product.detail || []).map(item => `<a class="entry" href="../${esc(item.href)}"><h2>${esc(item.label)}</h2><p>${esc(item.note)}</p></a>`).join('');
  return shell({
    title: `${product.name} · 产品档案`,
    base: '../',
    current: 'products/index.html',
    kicker: 'PRODUCT',
    heading: esc(product.name),
    lede: esc(product.summary),
    body: `<p class="note">${esc(product.maker)}</p>
${detail ? `<h2>更细的专档</h2>${detail}` : ''}
<h2>版本与节点</h2>${versions}
${people ? `<h2>档案里已经写明的人</h2><p class="note">这里不是完整简历。</p>${people}` : ''}
${product.watch ? `<h2>继续看</h2><p>${esc(product.watch)}</p>` : ''}`,
  });
}

function byPreferred(items, order) {
  return items.slice().sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia < 0 ? order.length : ia) - (ib < 0 ? order.length : ib) || String(a.id).localeCompare(String(b.id));
  });
}

const years = readJsonDir('years');
const companies = byPreferred(readJsonDir('companies'), ['openai', 'anthropic']);
const products = byPreferred(readJsonDir('products'), ['chatgpt', 'gemini', 'claude-code', 'grok', 'manus']);
if (!years.length) throw new Error('archive/years 为空');

const current = years.find(year => year.status === 'open') || years[years.length - 1];
writePage('year/index.html', yearPage(current));
years.forEach(year => writePage(`year/${year.year}.html`, yearPage(year)));

writePage('companies/index.html', shell({
  title: '公司档案 · AI 发展学习档案',
  base: '../',
  current: 'companies/index.html',
  kicker: 'COMPANIES',
  heading: '先看公司怎么做决定',
  lede: '每家公司一份档案：概况、关键决策，以及档案里已经点名的人。新增公司时，在 archive/companies/ 放一个 JSON，再运行 npm run build。',
  body: companies.map(company => `<a class="entry" href="${esc(company.id)}.html"><h2>${esc(company.name)}</h2><p>${esc(company.summary)}</p></a>`).join(''),
}));
companies.forEach(company => writePage(`companies/${company.id}.html`, companyPage(company)));

writePage('products/index.html', shell({
  title: '产品档案 · AI 发展学习档案',
  base: '../',
  current: 'products/index.html',
  kicker: 'PRODUCTS',
  heading: '产品按自己的版本往下长',
  lede: '模型发布会写进发展全景。产品自己的版本、改名和没核实的名称，写在这里。新增产品时，在 archive/products/ 放一个 JSON，再运行 npm run build。',
  body: products.map(product => `<a class="entry" href="${esc(product.id)}.html"><h2>${esc(product.name)}</h2><p>${esc(product.maker)}。${esc(product.summary)}</p></a>`).join(''),
}));
products.forEach(product => writePage(`products/${product.id}.html`, productPage(product)));

console.log(`已生成年内发展 ${current.year}、公司 ${companies.length} 家、产品 ${products.length} 个`);
