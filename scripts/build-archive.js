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
  { href: 'research/index.html', label: '前沿研究' },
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

function sourceLine(source) {
  const text = esc(source || '');
  if (!source) return '';
  if (/^https?:\/\//.test(source)) return `<a class="src" href="${text}">${text}</a>`;
  return `<span class="src">${text}</span>`;
}

function logoAlt(item) {
  return item.logoSource && /monogram/i.test(item.logoSource) ? `${item.name} 字母标` : `${item.name} logo`;
}

function logoChip(item, base) {
  if (!item.logo) return '';
  return `<span class="logo-chip"><img class="logo" src="${esc(base + item.logo)}" alt="${esc(logoAlt(item))}" width="24" height="24" loading="lazy"></span>`;
}

function shell({ title, base, current, kicker, heading, lede, mark, logo, body }) {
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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,640&family=Noto+Sans+SC:wght@420;560&family=Noto+Serif+SC:wght@560;650&display=swap" rel="stylesheet">
<style>
:root{--bg:#efe6d4;--bg2:#e7dcc6;--card:#f7f1e4;--line:#d3c6ae;--ink:#1c1914;--tx:#1c1914;--tx2:#4a4338;--tx3:#74685a;--acc:#9d341f;--deep:#24352c;--serif:'Noto Serif SC','Songti SC',serif;--sans:'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif;--display:'Fraunces','Noto Serif SC',serif}
*{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--tx);font-family:var(--sans);font-weight:420;line-height:1.75;-webkit-font-smoothing:antialiased;background-image:radial-gradient(ellipse at 8% -10%,rgba(157,52,31,.14),transparent 42%),linear-gradient(180deg,rgba(255,250,240,.55),transparent 220px)}
body::before{content:'';position:fixed;inset:0;pointer-events:none;opacity:.35;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.35'/></svg>");mix-blend-mode:multiply}
a{color:var(--acc);text-decoration:none}
a:hover{text-decoration:underline}
a:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.wrap{max-width:1240px;margin:0 auto;padding:28px 40px 88px;position:relative}
.masthead{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;padding:0 0 14px;border-bottom:3px solid var(--ink);box-shadow:0 1px 0 var(--acc)}
.brand{display:flex;align-items:baseline;gap:12px;color:var(--tx);text-decoration:none;font-family:var(--serif);font-weight:650;letter-spacing:.01em}
.brandmark{font-family:var(--display);font-weight:640;font-size:1.35rem;letter-spacing:-.04em;border-bottom:2px solid var(--acc)}
.sitenav{display:flex;gap:22px;flex-wrap:wrap;padding:16px 0 0;font-family:var(--serif);font-size:.92rem}
.sitenav a{color:var(--tx2);text-decoration:none}
.sitenav a[aria-current="page"]{color:var(--acc);box-shadow:inset 0 -2px 0 var(--acc)}
.hero{display:grid;grid-template-columns:1fr auto;gap:28px;align-items:end;padding:42px 0 8px}
.eyebrow{font-family:var(--display);font-size:.78rem;letter-spacing:.16em;color:var(--acc);font-weight:560;margin-bottom:14px}
h1{font-family:var(--serif);font-size:clamp(2.2rem,5vw,3.5rem);font-weight:650;letter-spacing:-.03em;line-height:1.18}
.sub{color:var(--tx2);font-size:1.02rem;max-width:40rem;margin-top:16px}
.title-row{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.logo-chip{display:inline-flex;align-items:center;justify-content:center;flex:none;width:46px;height:46px;padding:9px;background:var(--card);border:1px solid var(--line);border-radius:12px;box-shadow:0 1px 0 var(--ink)}
.logo-chip img{display:block;width:100%;height:100%;object-fit:contain}
.hero-year{font-family:var(--display);font-weight:560;font-size:clamp(4.2rem,8vw,6.4rem);line-height:1;letter-spacing:-.06em;color:transparent;-webkit-text-stroke:1.5px var(--acc);margin:0;justify-self:end;align-self:center}
h2{font-family:var(--serif);font-size:1.45rem;font-weight:650;margin:48px 0 8px;letter-spacing:-.02em}
h2 .sec{display:block;font-family:var(--display);font-size:.72rem;letter-spacing:.14em;color:var(--acc);font-weight:560;margin-bottom:6px}
.note{color:var(--tx2);font-size:.92rem;margin-top:10px}
.grid-2,.grid-3{display:grid;gap:18px 28px;margin-top:16px}
.grid-2{grid-template-columns:1fr 1fr}
.grid-3{grid-template-columns:repeat(3,1fr)}
.card{background:transparent;border-top:1px solid var(--ink);padding:16px 0 4px}
.card h3{font-family:var(--serif);font-size:1.12rem;font-weight:650;line-height:1.45}
.card p{margin-top:8px;color:var(--tx2)}
.qmark{font-family:var(--display);font-size:1.8rem;line-height:1;color:var(--acc);margin-bottom:8px}
.tl{list-style:none;margin-top:8px;border-left:1px solid var(--acc)}
.tl li{display:grid;grid-template-columns:13rem 1fr;gap:22px;padding:0 0 22px 20px;position:relative}
.tl li>*{min-width:0}
.tl li.person{grid-template-columns:1fr}
.tl li::before{content:'';position:absolute;left:-5px;top:8px;width:9px;height:9px;border-radius:50%;background:var(--bg);border:2px solid var(--acc)}
.tl h3{font-family:var(--serif);font-size:1.08rem;font-weight:650;line-height:1.45}
.tl p{color:var(--tx2);margin-top:6px}
.role{color:var(--ink)!important;font-family:var(--serif);margin-top:2px}
.dossier{display:block;color:inherit;border-top:1px solid var(--ink);padding:18px 0;text-decoration:none}
.dossier h2{margin:0 0 4px;font-size:1.35rem}
.dossier p{color:var(--tx2)}
.dossier:hover h2{color:var(--acc)}
.meta{font-family:var(--display);font-size:.92rem;color:var(--ink);font-weight:560;line-height:1.35}
.pending{display:inline-block;margin-left:8px;font-family:var(--sans);font-size:.68rem;letter-spacing:.08em;color:var(--acc);border:1px solid var(--acc);padding:0 6px;vertical-align:2px;white-space:nowrap}
.meta .pending{display:block;width:max-content;max-width:100%;margin:6px 0 0}
.src{display:block;margin-top:8px;font-size:.75rem;color:var(--tx3);word-break:break-all}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
.chips span{border-bottom:1px solid var(--acc);padding:2px 0;font-size:.82rem;color:var(--tx2)}
.entry{display:grid;grid-template-columns:4.5rem auto 1fr;gap:12px;color:inherit;border-top:1px solid var(--ink);padding:22px 0;text-decoration:none}
.entry:hover h2{color:var(--acc)}
.entry .idx{font-family:var(--display);font-size:1.7rem;color:var(--acc);line-height:1}
.entry h2{margin:0 0 6px;font-size:1.55rem}
.entry p{color:var(--tx2);font-size:.92rem}
.closing{margin-top:28px;padding:22px 22px 8px;background:var(--deep);color:#f3ecdf}
.closing h3{font-family:var(--serif);font-size:1.25rem}
.closing p,.closing .note{color:#e4d8c4}
.closing code{font-family:var(--display);font-size:.92rem}
footer{margin-top:42px;padding-top:14px;border-top:1px solid var(--ink);color:var(--tx3);font-size:.78rem}
@media(max-width:1000px){.wrap{padding:24px 28px 72px}}
@media(max-width:800px){.grid-2,.grid-3{grid-template-columns:1fr}.hero{grid-template-columns:1fr}.hero-year{font-size:4.2rem;justify-self:start}.tl li{grid-template-columns:1fr;gap:4px}}
@media(max-width:640px){.wrap{padding:20px 20px 64px}.sitenav{gap:14px 16px}.entry{grid-template-columns:2.6rem auto 1fr}.logo-chip{width:40px;height:40px;padding:8px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
</style>
</head>
<body>
<div class="wrap">
<header class="masthead">
  <a class="brand" href="${esc(base)}index.html"><span class="brandmark">AI</span><span>发展学习档案</span></a>
</header>
<nav class="sitenav" aria-label="档案分区">${nav}</nav>
<section class="hero">
  <div>
    <p class="eyebrow">${esc(kicker)}</p>
    <div class="title-row">${logo || ''}<h1>${heading}</h1></div>
    <p class="sub">${lede}</p>
  </div>
  ${mark ? `<p class="hero-year" aria-hidden="true">${esc(mark)}</p>` : ''}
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

function personCard(person) {
  return `<li class="person">
  <div>
    <h3>${esc(person.name)}${pending(person)}</h3>
    <p class="role">${esc(person.role)}</p>
    <p>${esc(person.note)}</p>
    ${sourceLine(person.source)}
  </div>
</li>`;
}

function eventCard(item) {
  return `<li>
  <p class="meta">${esc(item.date)}${pending(item)}</p>
  <div>
    <h3>${esc(item.title || item.name)}</h3>
    <p>${esc(item.why || item.note || item.what || '')}</p>
    ${item.what && item.why ? `<p class="note">${esc(item.what)}</p>` : ''}
    ${sourceLine(item.source)}
  </div>
</li>`;
}

function yearPage(year) {
  const open = year.status === 'open';
  const directions = year.directions.map((item, index) => `<article class="card"><p class="qmark">${String(index + 1).padStart(2, '0')}</p><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p>${sourceLine(item.source)}</article>`).join('');
  const quarters = year.quarters.map(item => `<article class="card"><p class="qmark">${esc(item.id)}</p><h3>${esc(item.name)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const events = year.keyEvents.map(eventCard).join('');
  const since = year.sinceLog ? `<h2><span class="sec">AFTER THE LOG</span>${esc(year.sinceLog.label)}</h2><p class="note">${esc(year.sinceLog.note)}</p><ol class="tl">${year.sinceLog.items.map(eventCard).join('')}</ol>` : '';
  const quarterClass = year.quarters.length > 3 ? 'grid-2' : 'grid-3';
  const quarterHeading = year.quarters.length === 4 ? '四个季度' : '季度';
  const rollover = open
    ? `<section class="closing"><h3>这一年还没收进全景结论</h3><p>发展全景仍会收录这一年的事件时间线。方向、重点和判断先写在本页，地址固定为 <code>year/${year.year}.html</code>。年终把本文件的 <code>status</code> 改成 <code>closed</code>，再运行 <code>node scripts/close-year.js ${year.year}</code>，然后 <code>npm run build</code>。脚本会把本页的判断写进 <code>history/closed-years/</code>，发展全景下次生成时放进「已收束的年度」，并链回这一页。</p><p class="note">未改成 closed 就运行，脚本会拒绝写入。新的一年开始后，年内发展首页会改指新的一年，这一页仍保留。</p></section>`
    : `<section class="closing"><h3>这一年已经收束</h3><p>结论应已写入发展全景的「已收束的年度」。新的一年请在 <code>archive/years/</code> 新建文件。</p></section>`;
  return shell({
    title: `${year.year} 年内发展 · AI 发展学习档案`,
    base: '../',
    current: 'year/index.html',
    kicker: open ? `YEAR IN PROGRESS · 截至 ${year.asOf}` : `YEAR CLOSED · ${year.year}`,
    heading: esc(year.title),
    lede: esc(year.thesis),
    mark: String(year.year),
    body: `<p class="note">${esc(year.coverage)} · 来源 ${esc(year.source)} · <a href="../${esc(year.fullLog)}">完整事件档</a></p>
<h2><span class="sec">DIRECTIONS</span>这一年要盯住的方向</h2><div class="grid-2">${directions}</div>
<h2><span class="sec">QUARTERS</span>${quarterHeading}</h2><div class="${quarterClass}">${quarters}</div>
<h2><span class="sec">KEY EVENTS</span>重点事件</h2><ol class="tl">${events}</ol>
${since}
<h2><span class="sec">ROLLOVER</span>跨年之后</h2>${rollover}`,
  });
}

function companyPage(company) {
  const decisions = company.decisions.map(eventCard).join('');
  const people = (company.people || []).map(personCard).join('');
  const chips = company.focus.map(item => `<span>${esc(item)}</span>`).join('');
  return shell({
    title: `${company.name} · 公司档案`,
    base: '../',
    current: 'companies/index.html',
    kicker: 'COMPANY',
    heading: esc(company.name),
    lede: esc(company.summary),
    logo: logoChip(company, '../'),
    body: `<div class="chips">${chips}</div>
<h2><span class="sec">DECISIONS</span>关键决策</h2><ol class="tl">${decisions}</ol>
<h2><span class="sec">PEOPLE</span>档案里已经写明的人</h2>
<p class="note">这里不是完整简历。只记录本档案写过的身份和场合，没写到的经历不补。</p>
<ol class="tl">${people}</ol>`,
  });
}

function productPage(product) {
  const versions = product.versions.map(item => eventCard({ ...item, title: item.name })).join('');
  const people = (product.people || []).map(personCard).join('');
  const detail = (product.detail || []).map(item => `<a class="dossier" href="../${esc(item.href)}"><h2>${esc(item.label)}</h2><p>${esc(item.note)}</p></a>`).join('');
  return shell({
    title: `${product.name} · 产品档案`,
    base: '../',
    current: 'products/index.html',
    kicker: 'PRODUCT',
    heading: esc(product.name),
    lede: esc(product.summary),
    body: `<p class="note">${esc(product.maker)}</p>
${detail ? `<h2><span class="sec">DOSSIERS</span>更细的专档</h2>${detail}` : ''}
<h2><span class="sec">VERSIONS</span>版本与节点</h2><ol class="tl">${versions}</ol>
${people ? `<h2><span class="sec">PEOPLE</span>档案里已经写明的人</h2><p class="note">这里不是完整简历。</p><ol class="tl">${people}</ol>` : ''}
${product.watch ? `<h2><span class="sec">WATCH</span>继续看</h2><p>${esc(product.watch)}</p>` : ''}`,
  });
}

function researchPage(topic) {
  const chips = (topic.focus || []).map(item => `<span>${esc(item)}</span>`).join('');
  const directions = (topic.directions || []).map((item, index) => `<article class="card"><p class="qmark">${String(index + 1).padStart(2, '0')}</p><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const milestones = (topic.milestones || []).map(eventCard).join('');
  const institutions = (topic.institutions || []).map(personCard).join('');
  return shell({
    title: `${topic.name} · 前沿研究`,
    base: '../',
    current: 'research/index.html',
    kicker: topic.kicker || 'FRONTIER RESEARCH',
    heading: esc(topic.name),
    lede: esc(topic.summary),
    body: `<p class="note">核心范式：${esc(topic.paradigm)}</p>
<div class="chips">${chips}</div>
<h2><span class="sec">PARADIGMS</span>核心突破与假说</h2><div class="grid-3">${directions}</div>
<h2><span class="sec">MILESTONES</span>关键里程碑与最新进展</h2><ol class="tl">${milestones}</ol>
${institutions ? `<h2><span class="sec">INSTITUTIONS</span>代表性实验室与机构</h2><ol class="tl">${institutions}</ol>` : ''}
${topic.watch ? `<h2><span class="sec">WATCH</span>继续看</h2><p>${esc(topic.watch)}</p>` : ''}`,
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
const companies = byPreferred(readJsonDir('companies'), ['openai', 'anthropic', 'google', 'deepseek', 'meta', 'xai', 'zhipu']);
const products = byPreferred(readJsonDir('products'), ['chatgpt', 'claude', 'gemini', 'deepseek', 'llama', 'claude-code', 'cursor', 'copilot', 'grok', 'glm', 'manus']);
const research = byPreferred(readJsonDir('research'), ['world-models', 'asi-labs', 'embodied-ai', 'ai-for-science', 'neuromorphic', 'autonomous-labs']);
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
  body: companies.map((company, index) => `<a class="entry" href="${esc(company.id)}.html"><span class="idx">${String(index + 1).padStart(2, '0')}</span>${logoChip(company, '../')}<span><h2>${esc(company.name)}</h2><p>${esc(company.summary)}</p></span></a>`).join(''),
}));
companies.forEach(company => writePage(`companies/${company.id}.html`, companyPage(company)));

writePage('products/index.html', shell({
  title: '产品档案 · AI 发展学习档案',
  base: '../',
  current: 'products/index.html',
  kicker: 'PRODUCTS',
  heading: '产品按自己的版本往下长',
  lede: '模型发布会写进发展全景。产品自己的版本、改名和没核实的名称，写在这里。新增产品时，在 archive/products/ 放一个 JSON，再运行 npm run build。',
  body: products.map((product, index) => `<a class="entry" href="${esc(product.id)}.html"><span class="idx">${String(index + 1).padStart(2, '0')}</span><span><h2>${esc(product.name)}</h2><p>${esc(product.maker)}。${esc(product.summary)}</p></span></a>`).join(''),
}));
products.forEach(product => writePage(`products/${product.id}.html`, productPage(product)));

writePage('research/index.html', shell({
  title: '前沿研究 · AI 发展学习档案',
  base: '../',
  current: 'research/index.html',
  kicker: 'RESEARCH',
  heading: '跳出 LLM 单一路径',
  lede: '大语言模型并非通往通用智能的唯一答案。世界模型、超级智能实验室（ASI Labs）、具身物理智能、科学智能（AI for Science）、类脑非冯计算与自主科研闭环，正在构筑除了语言预测之外下一代前沿智能的底层范式。',
  body: research.map((topic, index) => `<a class="entry" href="${esc(topic.id)}.html"><span class="idx">${String(index + 1).padStart(2, '0')}</span><span><h2>${esc(topic.name)}</h2><p>核心范式：${esc(topic.paradigm)}。${esc(topic.summary)}</p></span></a>`).join(''),
}));
research.forEach(topic => writePage(`research/${topic.id}.html`, researchPage(topic)));

console.log(`已生成年内发展 ${current.year}、公司 ${companies.length} 家、产品 ${products.length} 个、前沿研究 ${research.length} 个`);
