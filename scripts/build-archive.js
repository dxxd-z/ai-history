#!/usr/bin/env node
/**
 * build-archive.js — 由 archive/ 下的 JSON 生成年内发展、公司档案、产品档案、模型对照、前沿研究、NV 专题、人物志、评测说明、论文精读、精进、实务。
 *
 * 新增一年、一家公司、一个产品、一位人物，或改模型对照、NV 专题：改 JSON，再运行 npm run build。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ARCHIVE = path.join(ROOT, 'archive');

const NAV = [
  { href: 'ai-history.html', label: '全景' },
  { href: 'year/index.html', label: '年内' },
  { href: 'companies/index.html', label: '公司' },
  { href: 'nv/index.html', label: 'NV' },
  { href: 'products/index.html', label: '产品' },
  { href: 'models/index.html', label: '模型' },
  { href: 'research/index.html', label: '前沿' },
  { href: 'people/index.html', label: '人物' },
  { href: 'evals/index.html', label: '评测' },
  { href: 'papers/index.html', label: '论文' },
  { href: 'study/index.html', label: '精进' },
  { href: 'practice/index.html', label: '实务' },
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

function shell({ title, base, current, kicker, heading, lede, mark, logo, body, extraStyle = '', extraScript = '' }) {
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
.price-chart{margin-top:28px}.price-chart svg{width:100%;height:auto;display:block}.price-chart figcaption{color:var(--tx3);font-size:.78rem;margin-top:8px}
.deferred{margin-top:8px;padding-left:1.2rem;color:var(--tx2)}.deferred li{margin:8px 0}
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
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}${extraStyle ? `\n${extraStyle}` : ''}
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
</div>${extraScript ? `\n${extraScript}` : ''}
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
  const panorama = item.eventId ? `<a class="src" href="../ai-history.html#ev-${esc(item.eventId)}">发展全景中的同一条</a>` : '';
  return `<li>
  <p class="meta">${esc(item.date)}${pending(item)}</p>
  <div>
    <h3>${esc(item.title || item.name)}</h3>
    <p>${esc(item.why || item.note || item.what || '')}</p>
    ${item.what && item.why ? `<p class="note">${esc(item.what)}</p>\n    ` : ''}${item.dispute ? `<p class="note">争议：${esc(item.dispute)}</p>\n    ` : ''}${sourceLines(item)}${panorama ? `\n    ${panorama}` : ''}
  </div>
</li>`;
}

function priceChart() {
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'price-landmarks.json'), 'utf8'));
  const logs = spec.points.map(point => Math.log10(point.usdPerMillion));
  const min = Math.min(...logs);
  const max = Math.max(...logs);
  const span = max - min || 1;
  const row = 36;
  const height = 20 + spec.points.length * row;
  const bars = spec.points.map((point, index) => {
    const y = 8 + index * row;
    const width = 28 + ((Math.log10(point.usdPerMillion) - min) / span) * 250;
    const label = `${point.label} · ${point.date}`;
    return `<text x="0" y="${y + 14}" fill="#1c1914" font-size="13">${esc(label)}</text><rect x="250" y="${y}" width="${width.toFixed(1)}" height="18" fill="#9d341f"></rect><text x="${(258 + width).toFixed(1)}" y="${y + 13}" fill="#1c1914" font-size="12">${esc(point.display)}</text>`;
  }).join('');
  return `<figure class="price-chart"><svg viewBox="0 0 640 ${height}" role="img" aria-label="${esc(spec.title)}">
  <title>${esc(spec.title)}</title>
  ${bars}
</svg><figcaption>${esc(spec.title)}。单位：${esc(spec.unit)}。纵轴是模型与日期，横轴是对数刻度下的柱长。来源 ${esc(spec.source)}。${esc(spec.note)}</figcaption></figure>`;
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
${year.year === 2026 ? priceChart() : ''}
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
  const links = (company.links || []).map(link => `<a class="dossier" href="../${esc(link.href)}"><h2>${esc(link.label)}</h2><p>${esc(link.note)}</p></a>`).join('');
  return shell({
    title: `${company.name} · 公司档案`,
    base: '../',
    current: 'companies/index.html',
    kicker: 'COMPANY',
    heading: esc(company.name),
    lede: esc(company.summary),
    logo: logoChip(company, '../'),
    body: `<div class="chips">${chips}</div>
${links ? `<h2><span class="sec">TOPIC</span>相关专题</h2>${links}` : ''}
<h2><span class="sec">DECISIONS</span>关键决策</h2><ol class="tl">${decisions}</ol>
${people ? `<h2><span class="sec">PEOPLE</span>档案里已经写明的人</h2>
<p class="note">这里不是完整简历。只记录本档案写过的身份和场合，没写到的经历不补。</p>
<ol class="tl">${people}</ol>` : ''}`,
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

function sourceLines(item) {
  return [item.source, item.also].filter(Boolean).map(source => sourceLine(source)).join('');
}

function gpuRoadmapFigure(spec) {
  const head = `<div class="gpu-head" aria-hidden="true"><span>GPU</span><span>出货</span><span>显存</span><span>算力</span><span>功耗</span></div>`;
  const bands = spec.bands.map(band => {
    const rows = spec.rows.filter(row => row.band === band.id).map(row => {
      const marks = (row.powerMarks || []).map(mark => {
        const left = (mark.watts / spec.scaleWatts) * 100;
        return `<i class="tick" style="left:${left.toFixed(2)}%"></i>`;
      }).join('');
      const track = marks ? `<span class="track" aria-hidden="true">${marks}</span>` : '';
      const badge = row.now ? '<span class="now">页面写正在发货</span>' : '';
      const sources = row.sources.map(source => sourceLine(source)).join('');
      return `<div class="gpu-row" id="${esc(row.id)}">
  <div class="gpu-namecell"><p class="gpu-name">${esc(row.name)}${pending(row)}</p><p class="gpu-form">${esc(row.form)}</p>${badge}</div>
  <div><p class="k">出货</p><p>${esc(row.status)}</p></div>
  <div><p class="k">显存</p><p>${esc(row.memory)}</p></div>
  <div><p class="k">算力</p><p>${esc(row.compute)}</p></div>
  <div><p class="k">功耗</p><p>${esc(row.power)}</p>${track}</div>
  ${sources}
</div>`;
    }).join('');
    return `<section class="gpu-band" data-band="${esc(band.id)}">
  <header><h3>${esc(band.label)}</h3><p>${esc(band.note)}</p></header>
  ${head}
  ${rows}
</section>`;
  }).join('');
  return `<figure class="gpu-map" aria-label="${esc(spec.title)}">
  <figcaption>${esc(spec.note)}</figcaption>
  ${bands}
  <p class="map-scale">${esc(spec.scaleNote)}</p>
</figure>`;
}

const NV_STYLE = `
.jump{display:flex;gap:8px 16px;flex-wrap:wrap;margin-top:18px;font-family:var(--serif)}
.jump a{color:var(--tx2);border-bottom:1px solid var(--acc);text-decoration:none}
.jump a:hover{color:var(--acc)}
.gpu-map{margin-top:14px}
.gpu-map>figcaption{color:var(--tx2);font-size:.92rem}
.gpu-band{margin-top:22px;padding-left:14px}
.gpu-band[data-band="now"]{border-left:3px solid var(--acc)}
.gpu-band[data-band="shipped"]{border-left:3px solid var(--deep)}
.gpu-band[data-band="next"]{border-left:3px solid var(--tx3)}
.gpu-band>header{display:flex;gap:12px 22px;align-items:baseline;justify-content:space-between;flex-wrap:wrap}
.gpu-band h3{font-family:var(--serif);font-size:1.12rem;font-weight:650}
.gpu-band header p{color:var(--tx3);font-size:.82rem;max-width:40rem}
.gpu-head,.gpu-row{display:grid;grid-template-columns:7.6rem minmax(0,1.15fr) minmax(0,.95fr) minmax(0,1.2fr) minmax(0,1fr);gap:8px 14px;align-items:start}
.gpu-head{margin-top:12px;font-family:var(--display);font-size:.72rem;letter-spacing:.12em;color:var(--acc)}
.gpu-row{padding:14px 0 10px;border-top:1px solid var(--line)}
.gpu-row .src{grid-column:1 / -1;margin-top:2px}
.gpu-name{font-family:var(--serif);font-size:1.12rem;font-weight:650;line-height:1.35}
.gpu-form{color:var(--tx3);font-size:.82rem}
.now{display:inline-block;margin-top:6px;font-family:var(--sans);font-size:.68rem;letter-spacing:.06em;color:#f7f1e4;background:var(--acc);padding:1px 6px}
.gpu-row .k{display:none}
.track{position:relative;display:block;height:8px;margin-top:8px;background:var(--bg2);border-radius:99px}
.tick{position:absolute;top:-3px;width:2px;height:14px;margin-left:-1px;background:var(--deep)}
.gpu-band[data-band="now"] .tick{background:var(--acc)}
.map-scale{margin-top:12px;color:var(--tx3);font-size:.78rem}
@media(max-width:1000px){
  .gpu-head{display:none}
  .gpu-row{grid-template-columns:1fr 1fr}
  .gpu-namecell,.gpu-row .src{grid-column:1 / -1}
  .gpu-row .k{display:block;font-family:var(--display);font-size:.68rem;letter-spacing:.12em;color:var(--acc);margin-bottom:2px}
}
@media(max-width:640px){.gpu-row{grid-template-columns:1fr}}
`;

function nvPage(topic) {
  const jumps = [
    ['layers', '怎么读'],
    ['gpu-roadmap', 'GPU 路标'],
    ...topic.families.map(family => [family.id, family.name]),
    ...((topic.history || []).length ? [['history', '历程']] : []),
    ...((topic.gtc || []).length ? [['gtc', '大会']] : []),
    ['roadmap', '路标'],
    ['open', '待核'],
  ].map(([id, label]) => `<a href="#${esc(id)}">${esc(label)}</a>`).join('');
  const layers = topic.layers.map((item, index) => `<article class="card"><p class="qmark">${String(index + 1).padStart(2, '0')}</p><h3>${esc(item.title)}</h3><p>${esc(item.body)}</p></article>`).join('');
  const families = topic.families.map(family => {
    const cards = family.items.map(item => `<article class="card" id="${esc(item.id)}"><h3>${esc(item.name)}${pending(item)}</h3><p class="role">${esc(item.role)}</p><p>${esc(item.what)}</p>${sourceLines(item)}</article>`).join('');
    return `<h2 id="${esc(family.id)}"><span class="sec">${esc(family.sec)}</span>${esc(family.name)}</h2><p class="note">${esc(family.summary)}</p><div class="grid-2">${cards}</div>`;
  }).join('');
  const open = topic.open.map(item => `<li id="${esc(item.id)}"><b>${esc(item.title)}</b> ${esc(item.reason)}${sourceLines(item)}</li>`).join('');
  const history = (topic.history || []).length
    ? `<h2 id="history"><span class="sec">HISTORY</span>关键历程</h2>
<p class="note">收到 A100 为止。Hopper 及以后留在路标，同一条发布不写两遍。</p>
<ol class="tl">${topic.history.map(eventCard).join('')}</ol>`
    : '';
  const gtc = (topic.gtc || []).length
    ? `<h2 id="gtc"><span class="sec">GTC</span>大会与各地分会</h2>
<p class="note">只收新闻稿或技术博文写明是 GTC 主会、冠名 GTC 的分会，或写明城市的主题演讲。规格仍在产品卡和路标里。没有对上稿子的年份不补。</p>
<ol class="tl">${topic.gtc.map(eventCard).join('')}</ol>`
    : '';
  return shell({
    title: `${topic.title} · NV 专题`,
    base: '../',
    current: 'nv/index.html',
    kicker: `${topic.kicker} · 截至 ${topic.asOf}`,
    heading: esc(topic.title),
    lede: esc(topic.summary),
    mark: topic.name,
    extraStyle: NV_STYLE,
    body: `<p class="note">${esc(topic.scope)}</p>
<nav class="jump" aria-label="本页章节">${jumps}</nav>
<h2 id="layers"><span class="sec">HOW TO READ</span>怎么读一个名字</h2>
<div class="grid-3">${layers}</div>
<h2 id="gpu-roadmap"><span class="sec">GPU ROADMAP</span>${esc(topic.gpuRoadmap.title)}</h2>
${gpuRoadmapFigure(topic.gpuRoadmap)}
${families}
${history}
${gtc}
<h2 id="roadmap"><span class="sec">ROADMAP</span>路标</h2>
<p class="note">只记已经写进英伟达公开文本的节点。出货年如果只出现在后来的回顾句里，就按回顾句的年份写，不补成某一天。</p>
<ol class="tl">${topic.roadmap.map(eventCard).join('')}</ol>
<h2 id="open"><span class="sec">OPEN</span>先不写成定论</h2>
<ul class="deferred">${open}</ul>
${topic.watch ? `<h2><span class="sec">WATCH</span>继续看</h2><p>${esc(topic.watch)}</p>` : ''}`,
  });
}

const PERSON_TAGS = ['意见领袖', '原创思想者', '前沿实践者'];

function validatePerson(person) {
  const id = person.id || '(无 id)';
  for (const key of ['id', 'name', 'role', 'summary', 'bio']) {
    if (!person[key] || typeof person[key] !== 'string') throw new Error(`${id} 缺少 ${key}`);
  }
  if (!/^[a-z0-9-]+$/.test(person.id)) throw new Error(`${id} 的 id 只能用小写字母、数字和连字符`);
  if (!Array.isArray(person.tags) || person.tags.length === 0) throw new Error(`${id} 至少要有一个身份`);
  for (const tag of person.tags) {
    if (!PERSON_TAGS.includes(tag)) throw new Error(`${id} 的身份不在范围内：${tag}`);
  }
  for (const listName of ['achievements', 'views', 'directions']) {
    if (!Array.isArray(person[listName])) throw new Error(`${id} 的 ${listName} 必须是数组`);
  }
  if (!person.achievements.length) throw new Error(`${id} 的关键成就为空`);
  if (!person.directions.length) throw new Error(`${id} 的当前研究方向为空`);
  for (const listName of ['achievements', 'views', 'directions']) {
    for (const item of person[listName]) {
      if (!item.text || !item.source) throw new Error(`${id} 的${listName}有条目缺少 text 或 source`);
    }
  }
  for (const link of person.links || []) {
    if (!link.href || !link.label) throw new Error(`${id} 的链接缺少 href 或 label`);
    if (link.href.startsWith('/') || link.href.includes('..')) throw new Error(`${id} 的链接要用站内相对路径`);
  }
}

function personFactList(items, empty) {
  if (!items.length) return `<p class="note">${esc(empty)}</p>`;
  return `<ul>${items.map(item => `<li>${esc(item.text)}${pending(item)}${sourceLine(item.source)}</li>`).join('')}</ul>`;
}

function personGazetteCard(person) {
  const tags = person.tags.map(tag => `<span>${esc(tag)}</span>`).join('');
  const links = (person.links || []).map(link => `<a href="../${esc(link.href)}">${esc(link.label)}</a>`).join('');
  const en = person.nameEn ? `<span class="person-en">${esc(person.nameEn)}</span>` : '';
  const badge = person.pending ? pending({ pending: true }) : '';
  const kicker = (en || badge) ? `<span class="person-kicker">${en}${badge}</span>` : '';
  return `<article class="person" id="${esc(person.id)}" data-tags="${esc(person.tags.join('|'))}">
  <details>
    <summary>
      ${kicker}
      <span class="person-name">${esc(person.name)}</span>
      <span class="person-role">${esc(person.role)}</span>
      <span class="person-tags">${tags}</span>
      <span class="person-summary">${esc(person.summary)}</span>
      <span class="twist" aria-hidden="true"><span class="when-closed">展开</span><span class="when-open">收起</span></span>
    </summary>
    <div class="person-body">
      <section><h3><span class="sec">BIO</span>简历生平</h3><p>${esc(person.bio)}</p></section>
      <section><h3><span class="sec">WORK</span>关键成就</h3>${personFactList(person.achievements, '')}</section>
      <section><h3><span class="sec">VIEWS</span>关键观点</h3>${personFactList(person.views, '本档案没有收录可单独引用的公开观点。没有来源的句子不补。')}</section>
      <section><h3><span class="sec">NOW</span>当前研究方向</h3>${personFactList(person.directions, '')}</section>
      ${links ? `<p class="person-links">${links}</p>` : ''}
    </div>
  </details>
</article>`;
}

const PEOPLE_STYLE = `
.filters{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:22px;font-family:var(--serif)}
.filters button{background:none;border:0;border-bottom:1px solid transparent;color:var(--tx2);font:inherit;cursor:pointer;padding:2px 0}
.filters button[aria-pressed="true"]{color:var(--acc);border-bottom-color:var(--acc)}
.filters button:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.people-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px 28px;margin-top:8px}
.person{background:var(--card);border:1px solid var(--line);border-top:2px solid var(--ink);padding:16px 18px 12px;box-shadow:0 1px 0 var(--ink)}
.person[hidden]{display:none}
.person summary{display:grid;gap:6px;cursor:pointer;list-style:none}
.person summary::-webkit-details-marker{display:none}
.person summary:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.person-kicker{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-family:var(--display);font-size:.78rem;letter-spacing:.08em;color:var(--acc);min-height:1.2em}
.person-en{letter-spacing:.04em}
.person-name{font-family:var(--serif);font-size:1.55rem;font-weight:650;line-height:1.3;letter-spacing:-.02em}
.person-role{color:var(--tx);font-family:var(--serif);font-size:.95rem}
.person-tags{display:flex;gap:8px 14px;flex-wrap:wrap}
.person-tags span{border-bottom:1px solid var(--acc);font-size:.8rem;color:var(--tx2)}
.person-summary{color:var(--tx2)}
.twist{font-family:var(--display);font-size:.78rem;letter-spacing:.12em;color:var(--acc)}
.when-open{display:none}
.person details[open] .when-open{display:inline}
.person details[open] .when-closed{display:none}
.person-body{margin-top:14px;padding-top:4px;border-top:1px solid var(--line)}
.person-body h3{font-family:var(--serif);font-size:1.05rem;font-weight:650;margin:16px 0 6px}
.person-body h3 .sec{display:block;font-family:var(--display);font-size:.68rem;letter-spacing:.14em;color:var(--acc);font-weight:560;margin-bottom:2px}
.person-body p{color:var(--tx2)}
.person-body ul{margin:0 0 0 1.1rem;color:var(--tx2)}
.person-body li{margin:8px 0}
.person-links{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:16px}
@media(max-width:800px){.people-grid{grid-template-columns:1fr}}
`;

const PEOPLE_SCRIPT = `<script>
(function () {
  var buttons = document.querySelectorAll('[data-filter]');
  var cards = document.querySelectorAll('.person');
  var count = document.querySelector('.filter-count');
  function apply(key) {
    var n = 0;
    cards.forEach(function (card) {
      var tags = (card.getAttribute('data-tags') || '').split('|');
      var show = key === 'all' || tags.indexOf(key) !== -1;
      card.hidden = !show;
      if (show) n += 1;
    });
    if (count) count.textContent = n + ' 人';
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-filter') === key ? 'true' : 'false');
    });
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () { apply(button.getAttribute('data-filter')); });
  });
  function openFromHash() {
    var id = location.hash.slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    target.hidden = false;
    var panel = target.querySelector('details');
    if (panel) panel.open = true;
  }
  apply('all');
  openFromHash();
  window.addEventListener('hashchange', openFromHash);
})();
</script>`;

function byPreferred(items, order) {
  return items.slice().sort((a, b) => {
    const ia = order.indexOf(a.id);
    const ib = order.indexOf(b.id);
    return (ia < 0 ? order.length : ia) - (ib < 0 ? order.length : ib) || String(a.id).localeCompare(String(b.id));
  });
}

const EVAL_STYLE = `.eval-find{display:flex;align-items:center;gap:12px;margin-top:28px}
.eval-find label{font-family:var(--serif)}
.eval-find input{width:min(100%,28rem);font:inherit;padding:8px 10px;border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.eval-jump{display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:18px;align-items:baseline}
.eval-jump a{font-family:var(--display);font-size:.95rem;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--acc)}
.eval-jump a.jump-sec{font-family:var(--serif);color:var(--acc);border-bottom-color:transparent;flex-basis:100%;margin-top:8px}
.eval-jump[hidden],[data-eval-section][hidden],[data-eval-deferred][hidden],article.eval[hidden]{display:none}
.eval h3{font-family:var(--serif);font-size:1.22rem;font-weight:650;line-height:1.4}
.eval{border-top:1px solid var(--ink);padding:18px 0 8px}
@media(max-width:640px){.eval-find{align-items:stretch;flex-direction:column;gap:6px}}`;

const EVAL_SCRIPT = `<script>
(function () {
  var input = document.getElementById('eval-q');
  var empty = document.getElementById('eval-empty');
  if (!input) return;
  if (input.form) input.form.addEventListener('submit', function (event) { event.preventDefault(); });
  function apply() {
    var q = input.value.trim().toLowerCase();
    var n = 0;
    document.querySelectorAll('article.eval').forEach(function (card) {
      var show = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
      card.hidden = !show;
      if (show) n += 1;
    });
    document.querySelectorAll('[data-eval-section]').forEach(function (section) {
      section.hidden = !section.querySelector('article.eval:not([hidden])');
    });
    var jump = document.querySelector('.eval-jump');
    if (jump) jump.hidden = !!q;
    var deferred = document.querySelector('[data-eval-deferred]');
    if (deferred) deferred.hidden = !!q && deferred.textContent.toLowerCase().indexOf(q) === -1;
    if (empty) empty.hidden = n !== 0;
  }
  input.addEventListener('input', apply);
})();
</script>`;

function evalArticle(item) {
  const panorama = item.eventId ? `<a class="src" href="../ai-history.html#ev-${esc(item.eventId)}">发展全景中的同一条</a>` : '';
  return `<article class="eval" id="${esc(item.id)}">
  <p class="meta">${esc(item.abbr)}</p>
  <h3>${esc(item.expansion)}</h3>
  <p>${esc(item.plain)}</p>
  <p class="note">怎么读：${esc(item.score)}</p>
  <p class="note">边界：${esc(item.caveat)}</p>
  ${sourceLine(item.source)}${panorama ? `\n  ${panorama}` : ''}
</article>`;
}

function evalSection(group) {
  const note = group.note ? `<p class="note">${esc(group.note)}</p>\n` : '';
  return `<section data-eval-section id="${esc(group.id)}">
<h2><span class="sec">${esc(group.sec)}</span>${esc(group.title)}</h2>
${note}${group.items.map(evalArticle).join('\n')}
</section>`;
}

function evalsPage(data) {
  const tests = data.groups.reduce((sum, group) => sum + group.items.length, 0);
  const jump = [`<a class="jump-sec" href="#reading">怎么读分数</a>`]
    .concat(data.reading.map(item => `<a href="#${esc(item.id)}">${esc(item.abbr)}</a>`));
  data.groups.forEach(group => {
    jump.push(`<a class="jump-sec" href="#${esc(group.id)}">${esc(group.title)}</a>`);
    group.items.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.abbr)}</a>`));
  });
  const deferred = (data.deferred || []).map(item => `<li id="${esc(item.id)}"><b>${esc(item.title)}</b> ${esc(item.reason)}</li>`).join('');
  return shell({
    title: '评测 · AI 发展学习档案',
    base: '../',
    current: 'evals/index.html',
    kicker: 'EVALUATIONS',
    heading: '先把缩写展开',
    lede: '月志和发布稿里的分数，先看缩写指哪张卷、数字是哪种计分。版本、工具、厂商自报和第三方复测，都不能当成同一个数。这一页不给模型排名。',
    mark: String(tests).padStart(2, '0'),
    extraStyle: EVAL_STYLE,
    extraScript: EVAL_SCRIPT,
    body: `<form class="eval-find" role="search">
  <label for="eval-q">查缩写</label>
  <input id="eval-q" type="search" placeholder="例如 HLE、Elo、SWE" autocomplete="off">
</form>
<nav class="eval-jump" aria-label="缩写">${jump.join('')}</nav>
<p id="eval-empty" class="note" hidden>没有对上的缩写。可以换一个写法，或看页尾尚未单列的名称。</p>
<section data-eval-section id="reading">
<h2><span class="sec">HOW TO READ</span>怎么读分数</h2>
<p class="note">下面几条不是考试名称。它们决定一个数字到底是正确率、抽样通过率、偏好分、综合指数，还是越低越好的错误率。</p>
${data.reading.map(evalArticle).join('\n')}
</section>
${data.groups.map(evalSection).join('\n')}
<section data-eval-deferred>
<h2><span class="sec">DEFERRED</span>档案里出现、本页尚未单列</h2>
<ul class="deferred">${deferred}</ul>
</section>`,
  });
}

const PAPER_STYLE = `.eval-find{display:flex;align-items:center;gap:12px;margin-top:28px}
.eval-find label{font-family:var(--serif)}
.eval-find input{width:min(100%,28rem);font:inherit;padding:8px 10px;border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.eval-jump{display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:18px;align-items:baseline}
.eval-jump a{font-family:var(--display);font-size:.95rem;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--acc)}
.eval-jump a.jump-sec{font-family:var(--serif);color:var(--acc);border-bottom-color:transparent;flex-basis:100%;margin-top:8px}
.eval-jump[hidden],[data-eval-section][hidden],[data-eval-deferred][hidden],article.eval[hidden]{display:none}
.eval h3{font-family:var(--serif);font-size:1.22rem;font-weight:650;line-height:1.4}
.eval{border-top:1px solid var(--ink);padding:18px 0 8px}
.role{color:var(--ink)!important;font-family:var(--serif);margin-top:2px}
@media(max-width:640px){.eval-find{align-items:stretch;flex-direction:column;gap:6px}}`;

const PAPER_SCRIPT = `<script>
(function () {
  var input = document.getElementById('paper-q');
  var empty = document.getElementById('paper-empty');
  if (!input) return;
  if (input.form) input.form.addEventListener('submit', function (event) { event.preventDefault(); });
  function apply() {
    var q = input.value.trim().toLowerCase();
    var n = 0;
    document.querySelectorAll('article.eval').forEach(function (card) {
      var show = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
      card.hidden = !show;
      if (show) n += 1;
    });
    document.querySelectorAll('[data-eval-section]').forEach(function (section) {
      section.hidden = !section.querySelector('article.eval:not([hidden])');
    });
    var jump = document.querySelector('.eval-jump');
    if (jump) jump.hidden = !!q;
    var deferred = document.querySelector('[data-eval-deferred]');
    if (deferred) deferred.hidden = !!q && deferred.textContent.toLowerCase().indexOf(q) === -1;
    if (empty) empty.hidden = n !== 0;
  }
  input.addEventListener('input', apply);
})();
</script>`;

function paperLinks(item) {
  const extra = (item.links || []).map(link => `<a class="src" href="${esc(link.href)}">${esc(link.label)}</a>`).join('\n  ');
  const archive = item.archiveLink ? `<a class="src" href="${esc(item.archiveLink.href)}">${esc(item.archiveLink.label)}</a>` : '';
  const panorama = item.eventId ? `<a class="src" href="../ai-history.html#ev-${esc(item.eventId)}">发展全景中的同一条</a>` : '';
  return [sourceLine(item.source), extra, archive, panorama].filter(Boolean).join('\n  ');
}

function paperArticle(item) {
  const meta = [item.year, item.kind].filter(Boolean).join(' · ');
  const authors = item.authors ? `<p class="role">${esc(item.authors)}</p>\n  ` : '';
  return `<article class="eval" id="${esc(item.id)}">
  <p class="meta">${esc(meta)}</p>
  <h3>${esc(item.title)}</h3>
  ${authors}<p>${esc(item.mechanism || item.plain || '')}</p>
  ${item.read ? `<p class="note">怎么读：${esc(item.read)}</p>\n  ` : ''}${item.limit ? `<p class="note">边界：${esc(item.limit)}</p>\n  ` : ''}${paperLinks(item)}
</article>`;
}

function papersPage(data) {
  const byId = new Map();
  data.groups.forEach(group => group.items.forEach(item => byId.set(item.id, item)));
  const count = byId.size;
  const jump = ['<a class="jump-sec" href="#how">怎么使用</a>']
    .concat(data.how.map(item => `<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  data.groups.forEach(group => {
    jump.push(`<a class="jump-sec" href="#${esc(group.id)}">${esc(group.title)}</a>`);
    group.items.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  });
  jump.push('<a class="jump-sec" href="#prospects">前景判断</a>');
  data.judgments.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  const judgments = data.judgments.map(item => {
    const reads = item.reads.map(id => {
      const paper = byId.get(id);
      return `<a href="#${esc(id)}">${esc(paper ? paper.title : id)}</a>`;
    }).join('、');
    return `<article class="eval" id="${esc(item.id)}">
  <h3>${esc(item.title)}</h3>
  <p>${esc(item.plain)}</p>
  <p class="note">先读：${reads}</p>
</article>`;
  }).join('\n');
  const deferred = data.deferred.map(item => `<li id="${esc(item.id)}"><b>${esc(item.title)}</b> ${esc(item.reason)}</li>`).join('');
  const groups = data.groups.map(group => `<section data-eval-section id="${esc(group.id)}">
<h2><span class="sec">${esc(group.sec)}</span>${esc(group.title)}</h2>
<p class="note">${esc(group.question)}</p>
${group.items.map(paperArticle).join('\n')}
</section>`).join('\n');
  return shell({
    title: '论文 · AI 发展学习档案',
    base: '../',
    current: 'papers/index.html',
    kicker: 'PAPERS',
    heading: '先读机制，再谈前景',
    lede: '这里收改变过大模型和智能体运行机制判断的论文与长文。每条写它建立了什么、读的时候看哪里、以及它不能推出什么。',
    mark: String(count).padStart(2, '0'),
    extraStyle: PAPER_STYLE,
    extraScript: PAPER_SCRIPT,
    body: `<form class="eval-find" role="search">
  <label for="paper-q">查论文</label>
  <input id="paper-q" type="search" placeholder="例如 Chinchilla、注意力、RLHF" autocomplete="off">
</form>
<nav class="eval-jump" aria-label="论文">${jump.join('')}</nav>
<p id="paper-empty" class="note" hidden>没有对上的文献。可以换一个词，或看页尾未收进正文的范围。</p>
<section data-eval-section id="how">
<h2><span class="sec">HOW TO READ</span>怎么使用这一页</h2>
${data.how.map(item => `<article class="eval" id="${esc(item.id)}">
  <h3>${esc(item.title)}</h3>
  <p>${esc(item.plain)}</p>
  ${item.archiveLink ? `<a class="src" href="${esc(item.archiveLink.href)}">${esc(item.archiveLink.label)}</a>` : ''}
</article>`).join('\n')}
</section>
${groups}
<section data-eval-section id="prospects">
<h2><span class="sec">JUDGMENT</span>用这些文献做判断</h2>
<p class="note">下面五条是阅读顺序，不是预测。每条都指回上面的原文。</p>
${judgments}
</section>
<section data-eval-deferred>
<h2><span class="sec">DEFERRED</span>先不收进正文</h2>
<ul class="deferred">${deferred}</ul>
</section>`,
  });
}

const STUDY_LEVELS = { intro: '入门', mid: '中级', advanced: '高级' };

const STUDY_STYLE = `.filters{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:22px;font-family:var(--serif)}
.filters button{background:none;border:0;border-bottom:1px solid transparent;color:var(--tx2);font:inherit;cursor:pointer;padding:2px 0}
.filters button[aria-pressed="true"]{color:var(--acc);border-bottom-color:var(--acc)}
.filters button:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.eval-find{display:flex;align-items:center;gap:12px;margin-top:22px}
.eval-find label{font-family:var(--serif)}
.eval-find input{width:min(100%,28rem);font:inherit;padding:8px 10px;border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.eval-jump{display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:18px;align-items:baseline}
.eval-jump a{font-family:var(--display);font-size:.95rem;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--acc)}
.eval-jump a.jump-sec{font-family:var(--serif);color:var(--acc);border-bottom-color:transparent;flex-basis:100%;margin-top:8px}
.eval-jump[hidden],[data-study-section][hidden],[data-study-deferred][hidden],article.eval[hidden]{display:none}
.eval h3{font-family:var(--serif);font-size:1.22rem;font-weight:650;line-height:1.4}
.eval{border-top:1px solid var(--ink);padding:18px 0 8px}
.role{color:var(--ink)!important;font-family:var(--serif);margin-top:2px}
.level-grid{margin-top:28px}
.needs{margin:10px 0 0;padding-left:1.15rem;color:var(--tx2)}
.needs li{margin:4px 0}
@media(max-width:640px){.eval-find{align-items:stretch;flex-direction:column;gap:6px}}`;

const STUDY_SCRIPT = `<script>
(function () {
  var input = document.getElementById('study-q');
  var empty = document.getElementById('study-empty');
  var count = document.getElementById('study-count');
  var buttons = document.querySelectorAll('[data-level-filter]');
  var level = 'all';
  function apply() {
    var q = input ? input.value.trim().toLowerCase() : '';
    var n = 0;
    document.querySelectorAll('article.eval').forEach(function (card) {
      var lv = card.getAttribute('data-level');
      var levelOk = !lv || level === 'all' || lv === level;
      var textOk = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
      card.hidden = !(levelOk && textOk);
      if (!card.hidden && card.hasAttribute('data-resource')) n += 1;
    });
    document.querySelectorAll('[data-study-section]').forEach(function (section) {
      section.hidden = !section.querySelector('article.eval:not([hidden])');
    });
    var jump = document.querySelector('.eval-jump');
    if (jump) jump.hidden = !!(q || level !== 'all');
    var deferred = document.querySelector('[data-study-deferred]');
    if (deferred) {
      var miss = !!q && deferred.textContent.toLowerCase().indexOf(q) === -1;
      deferred.hidden = level !== 'all' || miss;
    }
    if (empty) empty.hidden = !!document.querySelector('article.eval:not([hidden])');
    if (count) count.textContent = '显示 ' + n + ' 条';
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      level = button.getAttribute('data-level-filter');
      buttons.forEach(function (other) {
        other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
      });
      apply();
    });
  });
  if (input) {
    if (input.form) input.form.addEventListener('submit', function (event) { event.preventDefault(); });
    input.addEventListener('input', apply);
  }
})();
</script>`;

function studyLinks(item) {
  const extra = (item.links || []).map(link => `<a class="src" href="${esc(link.href)}">${esc(link.label)}</a>`).join('\n  ');
  return [sourceLine(item.source), extra].filter(Boolean).join('\n  ');
}

function studyArticle(item, resource) {
  const level = STUDY_LEVELS[item.level] || item.level;
  const meta = [item.kind, level, item.lang].filter(Boolean).join(' · ');
  const resourceAttr = resource ? ' data-resource="true"' : '';
  return `<article class="eval" id="${esc(item.id)}" data-level="${esc(item.level)}"${resourceAttr}>
  <p class="meta">${esc(meta)}</p>
  <h3>${esc(item.title)}</h3>
  ${item.who ? `<p class="role">${esc(item.who)}</p>\n  ` : ''}<p>${esc(item.why || item.plain || '')}</p>
  ${item.use ? `<p class="note">怎么用：${esc(item.use)}</p>\n  ` : ''}${item.limit ? `<p class="note">边界：${esc(item.limit)}</p>\n  ` : ''}${studyLinks(item)}
</article>`;
}

function studyPage(data) {
  const resources = data.groups.flatMap(group => group.items);
  const byId = new Map(resources.map(item => [item.id, item]));
  const jump = ['<a class="jump-sec" href="#how">怎么选</a>']
    .concat(data.principles.map(item => `<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  jump.push('<a class="jump-sec" href="#paths">路径</a>');
  data.paths.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  data.groups.forEach(group => {
    jump.push(`<a class="jump-sec" href="#${esc(group.id)}">${esc(group.title)}</a>`);
    group.items.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  });
  const levelCards = data.levels.map((level, index) => {
    const needs = (level.needs || []).map(line => `<li>${esc(line)}</li>`).join('');
    return `<article class="card"><p class="qmark">${String(index + 1).padStart(2, '0')}</p><h3>${esc(level.label)}</h3><p>${esc(level.plain)}</p>${needs ? `<ul class="needs">${needs}</ul>` : ''}</article>`;
  }).join('');
  const filters = [['all', '全部'], ...data.levels.map(level => [level.id, level.label])].map(([key, label], index) => {
    const pressed = index === 0 ? 'true' : 'false';
    return `<button type="button" data-level-filter="${esc(key)}" aria-pressed="${pressed}">${esc(label)}</button>`;
  }).join('');
  const principles = data.principles.map(item => `<article class="eval" id="${esc(item.id)}">
  <h3>${esc(item.title)}</h3>
  <p>${esc(item.plain)}</p>
  ${studyLinks(item)}
</article>`).join('\n');
  const paths = data.paths.map(item => {
    const reads = item.reads.map(id => {
      const resource = byId.get(id);
      return `<a href="#${esc(id)}">${esc(resource ? resource.title : id)}</a>`;
    }).join('、');
    return `<article class="eval" id="${esc(item.id)}" data-level="${esc(item.level)}">
  <p class="meta">${esc(STUDY_LEVELS[item.level] || item.level)}</p>
  <h3>${esc(item.title)}</h3>
  <p>${esc(item.plain)}</p>
  <p class="note">顺着做：${reads}</p>
</article>`;
  }).join('\n');
  const groups = data.groups.map(group => `<section data-study-section id="${esc(group.id)}">
<h2><span class="sec">${esc(group.sec)}</span>${esc(group.title)}</h2>
<p class="note">${esc(group.question)}</p>
${group.items.map(item => studyArticle(item, true)).join('\n')}
</section>`).join('\n');
  const deferred = data.deferred.map(item => `<li id="${esc(item.id)}"><b>${esc(item.title)}</b> ${esc(item.reason)}</li>`).join('');
  return shell({
    title: '精进 · AI 发展学习档案',
    base: '../',
    current: 'study/index.html',
    kicker: 'STUDY',
    heading: '少收，收到能学完',
    lede: '人工智能、大模型和智能体的材料很多。这一页只留讲得清机制、并且能学完的课程、书、教程、代码、网站和账号，并按入门、中级、高级分开。进入每一级之前，先看卡片上要会什么。',
    mark: String(resources.length).padStart(2, '0'),
    extraStyle: STUDY_STYLE,
    extraScript: STUDY_SCRIPT,
    body: `<div class="grid-3 level-grid">${levelCards}</div>
<div class="filters" role="toolbar" aria-label="按级别筛选">${filters}</div>
<form class="eval-find" role="search">
  <label for="study-q">查材料</label>
  <input id="study-q" type="search" placeholder="例如 注意力、Karpathy、智能体" autocomplete="off">
</form>
<p id="study-count" class="note" aria-live="polite">显示 ${resources.length} 条</p>
<nav class="eval-jump" aria-label="精进目录">${jump.join('')}</nav>
<p id="study-empty" class="note" hidden>没有匹配的材料。可以换一个词，或看页尾列出的、故意不收的范围。</p>
<section data-study-section id="how">
<h2><span class="sec">HOW TO CHOOSE</span>怎么使用这一页</h2>
${principles}
</section>
<section data-study-section id="paths">
<h2><span class="sec">PATHS</span>三条路径</h2>
<p class="note">路径是阅读顺序。级别按钮会把另外两级的路径收起来。</p>
${paths}
</section>
${groups}
<section data-study-deferred>
<h2><span class="sec">DEFERRED</span>故意不收进正文</h2>
<ul class="deferred">${deferred}</ul>
</section>`,
  });
}

const PRACTICE_STYLE = `.filters{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:22px;font-family:var(--serif)}
.filters button{background:none;border:0;border-bottom:1px solid transparent;color:var(--tx2);font:inherit;cursor:pointer;padding:2px 0}
.filters button[aria-pressed="true"]{color:var(--acc);border-bottom-color:var(--acc)}
.filters button:focus-visible,.copy:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.eval-find{display:flex;align-items:center;gap:12px;margin-top:22px}
.eval-find label{font-family:var(--serif)}
.eval-find input{width:min(100%,28rem);font:inherit;padding:8px 10px;border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.eval-jump{display:flex;flex-wrap:wrap;gap:10px 16px;margin-top:18px;align-items:baseline}
.eval-jump a{font-family:var(--display);font-size:.95rem;color:var(--ink);text-decoration:none;border-bottom:1px solid var(--acc)}
.eval-jump a.jump-sec{font-family:var(--serif);color:var(--acc);border-bottom-color:transparent;flex-basis:100%;margin-top:8px}
.eval-jump[hidden],[data-practice-section][hidden],article.prompt[hidden],#how[hidden]{display:none}
.eval h3,.prompt h3{font-family:var(--serif);font-size:1.22rem;font-weight:650;line-height:1.4}
.eval,.prompt{border-top:1px solid var(--ink);padding:18px 0 8px}
.prompt-top{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}
.copy{flex:none;font:inherit;font-size:.82rem;background:var(--deep);color:#f3ecdf;border:0;padding:6px 12px;cursor:pointer}
.copy:hover,.copy[data-state="copied"]{background:var(--acc)}
.prompt pre{margin-top:12px;white-space:pre-wrap;word-break:break-word;font-family:var(--sans);font-size:.9rem;line-height:1.7;background:var(--card);border:1px solid var(--line);padding:14px 16px}
.prompt pre mark{background:transparent;color:var(--acc);font-weight:560}
.tags{display:flex;gap:8px 14px;flex-wrap:wrap;margin-top:10px}
.tags span{font-size:.75rem;color:var(--tx3);border-bottom:1px solid var(--line)}
@media(max-width:640px){.eval-find,.prompt-top{align-items:stretch;flex-direction:column;gap:8px}.copy{align-self:flex-start}}`;

const PRACTICE_SCRIPT = `<script>
(function () {
  var input = document.getElementById('practice-q');
  var empty = document.getElementById('practice-empty');
  var count = document.getElementById('practice-count');
  var buttons = document.querySelectorAll('[data-practice-filter]');
  var filter = 'all';
  function apply() {
    var q = input ? input.value.trim().toLowerCase() : '';
    var n = 0;
    document.querySelectorAll('article.prompt').forEach(function (card) {
      var cat = card.getAttribute('data-cat');
      var catOk = filter === 'all' || cat === filter;
      var textOk = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
      card.hidden = !(catOk && textOk);
      if (!card.hidden) n += 1;
    });
    document.querySelectorAll('[data-practice-section]').forEach(function (section) {
      section.hidden = !section.querySelector('article.prompt:not([hidden])');
    });
    var jump = document.querySelector('.eval-jump');
    var how = document.getElementById('how');
    var narrowed = !!(q || filter !== 'all');
    if (jump) jump.hidden = narrowed;
    if (how) how.hidden = narrowed;
    if (empty) empty.hidden = n !== 0;
    if (count) count.textContent = '显示 ' + n + ' 条';
  }
  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      filter = button.getAttribute('data-practice-filter');
      buttons.forEach(function (other) {
        other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
      });
      apply();
    });
  });
  if (input) {
    if (input.form) input.form.addEventListener('submit', function (event) { event.preventDefault(); });
    input.addEventListener('input', apply);
  }
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }
  document.querySelectorAll('[data-copy]').forEach(function (button) {
    button.addEventListener('click', function () {
      var node = document.getElementById(button.getAttribute('data-copy'));
      if (!node) return;
      var text = node.textContent;
      var label = button.getAttribute('data-label') || '复制';
      function show(message, state) {
        button.textContent = message;
        if (state) button.setAttribute('data-state', state);
        else button.removeAttribute('data-state');
        window.setTimeout(function () {
          button.textContent = label;
          button.removeAttribute('data-state');
        }, 1600);
      }
      function copied() { show('已复制', 'copied'); }
      function failed() {
        var range = document.createRange();
        range.selectNodeContents(node);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        show('请手动复制');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(copied).catch(function () {
          if (fallbackCopy(text)) copied();
          else failed();
        });
      } else if (fallbackCopy(text)) copied();
      else failed();
    });
  });
})();
</script>`;

function promptBody(text) {
  return esc(text).replace(/\{\{[^{}]+\}\}/g, match => `<mark>${match}</mark>`);
}

function practiceArticle(item, cat) {
  const tags = (item.tags || []).map(tag => `<span>${esc(tag)}</span>`).join('');
  const named = (item.sources || []).map(source => `<a class="src" href="${esc(source.href)}">${esc(source.label)}</a>`).join('\n  ');
  const preId = `prompt-${item.id}`;
  return `<article class="prompt" id="${esc(item.id)}" data-cat="${esc(cat)}">
  <div class="prompt-top">
    <h3>${esc(item.title)}</h3>
    <button type="button" class="copy" data-copy="${esc(preId)}" data-label="复制" aria-label="复制：${esc(item.title)}">复制</button>
  </div>
  <p class="role">${esc(item.when)}</p>
  <p>${esc(item.why)}</p>
  <pre id="${esc(preId)}">${promptBody(item.prompt)}</pre>
  ${tags ? `<p class="tags">${tags}</p>` : ''}
  ${named}
</article>`;
}

function practicePage(data) {
  const prompts = data.groups.flatMap(group => group.items);
  const jump = ['<a class="jump-sec" href="#how">用法</a>']
    .concat(data.principles.map(item => `<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  data.groups.forEach(group => {
    jump.push(`<a class="jump-sec" href="#${esc(group.id)}">${esc(group.title)}</a>`);
    group.items.forEach(item => jump.push(`<a href="#${esc(item.id)}">${esc(item.title)}</a>`));
  });
  const filters = [['all', '全部'], ...data.groups.map(group => [group.id, group.short || group.title])].map(([key, label], index) => {
    const pressed = index === 0 ? 'true' : 'false';
    return `<button type="button" data-practice-filter="${esc(key)}" aria-pressed="${pressed}">${esc(label)}</button>`;
  }).join('');
  const principles = data.principles.map(item => `<article class="eval" id="${esc(item.id)}">
  <h3>${esc(item.title)}</h3>
  <p>${esc(item.plain)}</p>
  ${(item.links || []).map(link => `<a class="src" href="${esc(link.href)}">${esc(link.label)}</a>`).join('\n  ')}
</article>`).join('\n');
  const groups = data.groups.map(group => `<section data-practice-section id="${esc(group.id)}">
<h2><span class="sec">${esc(group.sec)}</span>${esc(group.title)}</h2>
<p class="note">${esc(group.question)}</p>
${group.items.map(item => practiceArticle(item, group.id)).join('\n')}
</section>`).join('\n');
  return shell({
    title: '实务 · AI 发展学习档案',
    base: '../',
    current: 'practice/index.html',
    kicker: 'PRACTICE',
    heading: '先换场景，再复制提示词',
    lede: '按通用、判断、研究、读书、商业模式九宫格和 NotebookLM 分开。每条都写了什么时候用、依据哪份公开说明，以及可以直接复制的提示词。花括号里的字先换成你的内容。',
    mark: String(prompts.length),
    extraStyle: PRACTICE_STYLE,
    extraScript: PRACTICE_SCRIPT,
    body: `<div class="filters" role="toolbar" aria-label="按场景筛选">${filters}</div>
<form class="eval-find" role="search">
  <label for="practice-q">查提示词</label>
  <input id="practice-q" type="search" placeholder="例如 苏格拉底、九宫格、事实核查、压缩" autocomplete="off">
</form>
<p id="practice-count" class="note" aria-live="polite">显示 ${prompts.length} 条</p>
<nav class="eval-jump" aria-label="实务目录">${jump.join('')}</nav>
<p id="practice-empty" class="note" hidden>没有匹配的提示词。可以换一个场景，或少打几个字。</p>
<section id="how">
<h2><span class="sec">HOW TO USE</span>怎么用这一页</h2>
${principles}
</section>
${groups}`,
  });
}

const MODEL_ACCESS = { closed: '闭源', 'open-weights': '开放权重', unstated: '未写明' };

const MODEL_STYLE = `.filters{display:flex;gap:8px 18px;flex-wrap:wrap;margin-top:22px;font-family:var(--serif)}
.filters button,.compare button{background:none;border:0;border-bottom:1px solid transparent;color:var(--tx2);font:inherit;cursor:pointer;padding:2px 0}
.filters button[aria-pressed="true"],.compare button[aria-pressed="true"]{color:var(--acc);border-bottom-color:var(--acc)}
.filters button:focus-visible,.compare button:focus-visible,.model summary:focus-visible{outline:3px solid var(--acc);outline-offset:4px}
.eval-find{display:flex;align-items:center;gap:12px;margin-top:18px}
.eval-find label{font-family:var(--serif)}
.eval-find input{width:min(100%,28rem);font:inherit;padding:8px 10px;border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.compare-wrap{overflow-x:auto;margin-top:14px;border-top:2px solid var(--ink)}
.compare{width:100%;border-collapse:separate;border-spacing:0;font-size:.8rem;line-height:1.35}
.compare th,.compare td{padding:4px 8px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap;vertical-align:baseline}
.compare th{font-family:var(--sans);font-size:.72rem;font-weight:500;color:var(--tx3)}
.compare .name,.compare th:first-child{position:sticky;left:0;background:var(--bg);z-index:1}
.compare td.name{box-shadow:1px 0 0 var(--line);white-space:normal;min-width:8.5rem}
.compare .who{white-space:normal;min-width:6.5rem;color:var(--tx2)}
.compare .num{text-align:right;font-family:var(--display);font-variant-numeric:tabular-nums}
.compare a{color:inherit;text-decoration:none;border-bottom:1px solid var(--acc)}
.compare tr.top td,.compare tr.top a{color:var(--acc)}
.compare tr.top .name{font-weight:650}
.compare tr[hidden]{display:none}
.model-reading{display:grid;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr));gap:8px 28px;margin-top:28px}
.model-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:12px;margin-top:14px}
.model{background:var(--card);border:1px solid var(--line);border-top:2px solid var(--ink);box-shadow:0 1px 0 var(--ink)}
.model[hidden]{display:none}
.model summary{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 14px;cursor:pointer;list-style:none}
.model summary::-webkit-details-marker{display:none}
.model .name{font-family:var(--serif);font-size:1.12rem;font-weight:650;line-height:1.3}
.model .who,.model .meta-line{color:var(--tx2);font-size:.84rem}
.model .meta-line{white-space:nowrap}
.model .ctx{font-family:var(--display);font-size:1.45rem;line-height:1.05}
.model .face-price{grid-column:2;grid-row:1 / span 5;align-self:start;text-align:right;font-family:var(--display);font-size:.92rem;line-height:1.45}
.model .k{display:block;font-family:var(--sans);font-size:.72rem;color:var(--tx3);font-weight:500}
.model .face-price .k{display:inline;margin-right:2px}
.model .chev{grid-column:1 / -1;font-family:var(--sans);font-size:.72rem;color:var(--acc)}
.model details[open] summary{border-bottom:1px solid var(--line)}
.model .detail{padding:10px 14px 12px}
.model .detail p{margin-top:8px}
.bands{width:100%;border-collapse:collapse;margin-top:8px;font-size:.82rem}
.bands th,.bands td{padding:3px 6px 3px 0;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.bands th{font-family:var(--sans);font-size:.72rem;font-weight:500;color:var(--tx3)}
.bands td:not(:first-child),.bands th:not(:first-child){text-align:right;font-family:var(--display)}
.model .links{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}
.field{display:block;font-family:var(--display);font-size:.72rem;letter-spacing:.08em;color:var(--acc);margin-bottom:2px}
@media(max-width:640px){.eval-find{align-items:stretch;flex-direction:column;gap:6px}.model-list{grid-template-columns:1fr}}`;

const MODEL_SCRIPT = `<script>
(function () {
  var input = document.getElementById('model-q');
  var empty = document.getElementById('model-empty');
  var count = document.getElementById('model-count');
  var body = document.querySelector('.model-list');
  var tableBody = document.querySelector('.compare tbody');
  var accessButtons = document.querySelectorAll('[data-access-filter]');
  var sceneButtons = document.querySelectorAll('[data-scene-filter]');
  var sortButtons = document.querySelectorAll('[data-sort]');
  var access = 'all';
  var scene = 'all';
  var sort = 'date';
  if (!body) return;
  function byName(a, b) {
    return (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '', 'zh');
  }
  function byNumber(attr, a, b, direction) {
    var pa = a.getAttribute(attr) || '';
    var pb = b.getAttribute(attr) || '';
    if (!pa !== !pb) return pa ? -1 : 1;
    if (pa && pb && Number(pa) !== Number(pb)) {
      var diff = Number(pa) - Number(pb);
      return direction === 'desc' ? -diff : diff;
    }
    return 0;
  }
  function compareRows(a, b) {
    if (sort === 'price' || sort === 'cache' || sort === 'output') {
      var priceAttr = sort === 'cache' ? 'data-cache' : sort === 'output' ? 'data-output' : 'data-price';
      var byPrice = byNumber(priceAttr, a, b, 'desc');
      if (byPrice) return byPrice;
    } else if (sort === 'context') {
      var byContext = byNumber('data-context', a, b, 'desc');
      if (byContext) return byContext;
    }
    var byDate = b.getAttribute('data-date').localeCompare(a.getAttribute('data-date'));
    if (byDate) return byDate;
    return byName(a, b);
  }
  function apply() {
    var q = input ? input.value.trim().toLowerCase() : '';
    var rows = Array.prototype.slice.call(body.querySelectorAll('article.model'));
    var n = 0;
    rows.forEach(function (row) {
      var accessOk = access === 'all' || row.getAttribute('data-access') === access;
      var sceneOk = scene === 'all' || row.getAttribute('data-scene') === scene;
      var textOk = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
      row.hidden = !(accessOk && sceneOk && textOk);
      if (!row.hidden) n += 1;
    });
    var visible = rows.filter(function (row) { return !row.hidden; });
    var hidden = rows.filter(function (row) { return row.hidden; });
    visible.sort(compareRows);
    visible.concat(hidden).forEach(function (row) { body.appendChild(row); });
    if (tableBody) {
      var tableRows = Array.prototype.slice.call(tableBody.querySelectorAll('tr'));
      var shown = new Set(visible.map(function (row) { return row.id; }));
      tableRows.forEach(function (row) { row.hidden = !shown.has(row.getAttribute('data-id')); });
      tableRows.sort(function (a, b) {
        var ah = a.hidden ? 1 : 0;
        var bh = b.hidden ? 1 : 0;
        if (ah !== bh) return ah - bh;
        return compareRows(a, b);
      });
      tableRows.forEach(function (row) { tableBody.appendChild(row); });
    }
    if (count) count.textContent = '显示 ' + n + ' 个';
    if (empty) empty.hidden = n !== 0;
  }
  function openFromHash() {
    var card = location.hash ? document.getElementById(location.hash.slice(1)) : null;
    var details = card && card.querySelector('details');
    if (details) details.open = true;
  }
  function press(buttons, attr, value) {
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute(attr) === value ? 'true' : 'false');
    });
  }
  accessButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      access = button.getAttribute('data-access-filter');
      press(accessButtons, 'data-access-filter', access);
      apply();
    });
  });
  sceneButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      scene = button.getAttribute('data-scene-filter');
      press(sceneButtons, 'data-scene-filter', scene);
      apply();
    });
  });
  sortButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      sort = button.getAttribute('data-sort');
      press(sortButtons, 'data-sort', sort);
      apply();
    });
  });
  if (input) {
    if (input.form) input.form.addEventListener('submit', function (event) { event.preventDefault(); });
    input.addEventListener('input', apply);
  }
  document.querySelectorAll('.compare a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      var card = document.getElementById(link.getAttribute('href').slice(1));
      var details = card && card.querySelector('details');
      if (details) details.open = true;
    });
  });
  window.addEventListener('hashchange', openFromHash);
  apply();
  openFromHash();
})();
</script>`;

function modelAccessLabel(model) {
  if (model.access === 'open-weights') return model.license ? `开放权重 · ${model.license}` : '开放权重';
  return MODEL_ACCESS[model.access] || model.access;
}

function modelSourceLink(source) {
  const text = esc(source || '');
  if (!source) return '';
  const href = /^https?:\/\//.test(source) ? text : `../${text}`;
  return `<a class="src" href="${href}">${text}</a>`;
}

function modelCompanyCell(model) {
  const name = model.companyHref
    ? `<a href="../${esc(model.companyHref)}">${esc(model.company)}</a>`
    : esc(model.company);
  const product = model.productHref ? `<a class="src" href="../${esc(model.productHref)}">产品档案</a>` : '';
  return `${name}${product}`;
}

function usdSortValue(model, key) {
  const price = model.price || {};
  if (price.currency !== 'USD' || !Number.isFinite(price[key]) || price[key] < 0) return '';
  if ((key === 'input' || key === 'output') && (price.kind !== 'io' || price[key] <= 0)) return '';
  return String(price[key]);
}

function modelAttrs(model) {
  const tokens = Number.isInteger(model.context && model.context.tokens) ? String(model.context.tokens) : '';
  return `data-access="${esc(model.access)}" data-scene="${esc(model.scene)}" data-date="${esc(model.released)}" data-name="${esc(model.name)}" data-price="${esc(usdSortValue(model, 'input'))}" data-cache="${esc(usdSortValue(model, 'cache'))}" data-output="${esc(usdSortValue(model, 'output'))}" data-context="${esc(tokens)}"`;
}

const TOP_PRICE_FAMILY = {
  'companies/openai.html': 'openai',
  'companies/anthropic.html': 'anthropic',
  'companies/google.html': 'gemini',
};

function topPricedIds(models) {
  const best = new Map();
  for (const model of models) {
    const family = TOP_PRICE_FAMILY[model.companyHref];
    const raw = usdSortValue(model, 'input');
    if (!family || raw === '') continue;
    const amount = Number(raw);
    const current = best.get(family);
    if (!current || amount > current.amount) best.set(family, { amount, ids: [model.id] });
    else if (amount === current.amount) current.ids.push(model.id);
  }
  return new Set([...best.values()].flatMap(item => item.ids));
}

function modelFacePrices(price) {
  return (price.rows || []).map(row => `<span class="k">${esc(row.label)}</span> ${esc(row.text)}`).join('<br>');
}

function modelBandTable(price) {
  if (!Array.isArray(price.bands) || !price.bands.length) return '';
  const rows = price.bands.map(band => `<tr><td>${esc(band.label)}</td><td>${esc(band.input)}</td><td>${esc(band.cache)}</td><td>${esc(band.output)}</td></tr>`).join('');
  return `<table class="bands"><thead><tr><th>分档</th><th>输入</th><th>缓存</th><th>输出</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function modelLinks(model) {
  if (!Array.isArray(model.links) || !model.links.length) return '';
  const anchors = model.links.map(link => {
    const href = /^https?:\/\//.test(link.href) ? link.href : `../${link.href}`;
    return `<a href="${esc(href)}">${esc(link.label)}</a>`;
  }).join('');
  return `<p class="links"><span class="field">链接</span>${anchors}</p>`;
}

function modelCompareRow(model, topIds) {
  const context = model.context || {};
  const byLabel = new Map((model.price.rows || []).map(row => [row.label, row.text]));
  const cells = ['缓存', '输入', '输出'].map(label => `<td class="num">${esc(byLabel.get(label) || '未记')}</td>`).join('');
  const top = topIds.has(model.id) ? ' class="top"' : '';
  return `<tr data-id="${esc(model.id)}"${top} ${modelAttrs(model)}>
  <td class="name"><a href="#${esc(model.id)}">${esc(model.name)}</a>${pending(model)}</td>
  <td class="who">${esc(model.company)}</td>
  <td>${esc(model.released)}</td>
  <td class="num">${esc(context.label || '未记')}</td>
  <td class="num">${esc(context.outputLabel || '未记')}</td>
  ${cells}
  <td>${esc(MODEL_ACCESS[model.access] || model.access)}</td>
</tr>`;
}

function modelCard(model) {
  const context = model.context || {};
  const contextNote = context.note ? `<p class="note">${esc(context.note)}</p>` : '';
  const priceNote = model.price.note ? `<p class="note">${esc(model.price.note)}</p>` : '';
  const extra = model.note ? `<p class="note">${esc(model.note)}</p>` : '';
  const output = context.outputLabel ? `<p><span class="field">最大输出</span>${esc(context.outputLabel)}</p>` : '';
  const more = Array.isArray(model.price.bands) && model.price.bands.length > 1 ? '详情 · 含分档' : '详情';
  return `<article class="model" id="${esc(model.id)}" ${modelAttrs(model)}>
<details>
  <summary>
    <span class="name">${esc(model.name)}${pending(model)}</span>
    <span class="face-price"><span class="k">每百万 token</span><br>${modelFacePrices(model.price)}</span>
    <span class="who">${esc(model.company)}</span>
    <span class="meta-line">${esc(model.released)}</span>
    <span class="meta-line">${esc(modelAccessLabel(model))}</span>
    <span class="ctx"><span class="k">上下文</span>${esc(context.label || '未记')}</span>
    <span class="chev">${more}</span>
  </summary>
  <div class="detail">
    <p class="who"><span class="field">公司</span>${modelCompanyCell(model)}</p>
    <p><span class="field">最佳场景</span>${esc(model.bestFor)}</p>
    ${output}
    ${modelBandTable(model.price)}
    ${contextNote}
    ${priceNote}
    ${extra}
    ${modelLinks(model)}
    ${modelSourceLink(model.source)}
  </div>
</details>
</article>`;
}

function modelFilterButtons(items, attr) {
  return items.map(([key, label], index) => {
    const pressed = index === 0 ? 'true' : 'false';
    return `<button type="button" ${attr}="${esc(key)}" aria-pressed="${pressed}">${esc(label)}</button>`;
  }).join('');
}

function modelsPage(data) {
  const scenes = new Map(data.scenes.map(scene => [scene.id, scene.label]));
  const reading = data.reading.map((item, index) => `<article class="card" id="${esc(item.id)}"><p class="qmark">${String(index + 1).padStart(2, '0')}</p><h3>${esc(item.title)}</h3><p>${esc(item.plain)}</p></article>`).join('');
  const accessFilters = modelFilterButtons([['all', '全部'], ['closed', '闭源'], ['open-weights', '开放权重'], ['unstated', '未写明']], 'data-access-filter');
  const sceneFilters = modelFilterButtons([['all', '全部场景'], ...data.scenes.map(scene => [scene.id, scene.label])], 'data-scene-filter');
  const sortFilters = modelFilterButtons([['date', '按发布时间'], ['context', '按上下文'], ['price', '按输入价从高到低']], 'data-sort');
  const tableRows = [];
  const cards = [];
  const topIds = topPricedIds(data.models);
  data.models.forEach(model => {
    if (!scenes.has(model.scene)) throw new Error(`${model.id} 的场景不在列表里`);
    if (!model.price || (model.price.rows || []).length !== 3) throw new Error(`${model.id} 的价格不是三行`);
    tableRows.push(modelCompareRow(model, topIds));
    cards.push(modelCard(model));
  });
  const deferred = data.deferred.map(item => `<li id="${esc(item.id)}"><b>${esc(item.title)}</b> ${esc(item.reason)}</li>`).join('');
  return shell({
    title: '模型 · AI 发展学习档案',
    base: '../',
    current: 'models/index.html',
    kicker: `MODELS · 截至 ${data.asOf}`,
    heading: '跟当前还在对照的型号',
    lede: '顶部的表把名称、上下文、最大输出，以及每百万 token 的缓存、输入、输出排在一起。点价格列时从高到低排。强调色标出 OpenAI、Anthropic、Gemini 里标准输入价最高的型号。卡片只露名称、上下文和主档价格，点开才是峰谷、长度分档和来源。链接指到 Arena、Artificial Analysis 和本档案的评测页。这一页不抄榜上的名次。',
    mark: String(data.models.length).padStart(2, '0'),
    extraStyle: MODEL_STYLE,
    extraScript: MODEL_SCRIPT,
    body: `<p class="note">对照停在 ${esc(data.asOf)}。之后的发布还没写进来。改型号时编辑 <code>archive/models.json</code>，再运行 <code>npm run build</code>。</p>
<h2><span class="sec">COMPARE</span>对照</h2>
<p class="note">价格列是缓存、输入、输出。点这三列时从高到低排。强调色是 OpenAI、Anthropic、Gemini 里标准输入价最高的型号，价格相同的都标上。有峰谷时主档用离峰未命中，有长度或日期分界时用当前仍在写的那一档。点模型名打开下面的卡片。窄屏可以横向滑动，模型名留在左侧。</p>
<div class="compare-wrap"><table class="compare">
<thead><tr>
<th>模型</th><th>公司</th><th><button type="button" data-sort="date" aria-pressed="true">发布</button></th><th><button type="button" data-sort="context" aria-pressed="false">上下文</button></th><th>最大输出</th><th><button type="button" data-sort="cache" aria-pressed="false">缓存</button></th><th><button type="button" data-sort="price" aria-pressed="false">输入</button></th><th><button type="button" data-sort="output" aria-pressed="false">输出</button></th><th>开放</th>
</tr></thead>
<tbody>${tableRows.join('')}</tbody>
</table></div>
<div class="model-reading">${reading}</div>
<div class="filters" role="toolbar" aria-label="按开放方式筛选">${accessFilters}</div>
<div class="filters" role="toolbar" aria-label="按场景筛选">${sceneFilters}</div>
<form class="eval-find" role="search">
  <label for="model-q">查模型</label>
  <input id="model-q" type="search" placeholder="例如 Astra、DeepSeek、开放权重" autocomplete="off">
</form>
<div class="filters" role="toolbar" aria-label="排序">${sortFilters}</div>
<p id="model-count" class="note" aria-live="polite">显示 ${data.models.length} 个</p>
<p id="model-empty" class="note" hidden>没有对上的型号。可以换一个词，或看页尾没有放进当前表的名字。</p>
<div class="model-list">${cards.join('')}</div>
<h2><span class="sec">DEFERRED</span>先不放进当前表</h2>
<ul class="deferred">${deferred}</ul>`,
  });
}

const years = readJsonDir('years');
const companies = byPreferred(readJsonDir('companies'), ['openai', 'anthropic', 'google', 'deepseek', 'meta', 'xai', 'zhipu', 'nvidia', 'huawei']);
const products = byPreferred(readJsonDir('products'), ['chatgpt', 'claude', 'gemini', 'deepseek', 'llama', 'claude-code', 'cursor', 'copilot', 'grok', 'glm', 'manus', 'qwen', 'kimi', 'muse', 'dots', 'cue', 'gemini-agent', 'claude-duet', 'aws-quick']);
const research = byPreferred(readJsonDir('research'), ['world-models', 'asi-labs', 'embodied-ai', 'ai-for-science', 'neuromorphic', 'autonomous-labs']);
const people = byPreferred(readJsonDir('people'), [
  'andrej-karpathy', 'fei-fei-li', 'andrew-ng', 'yoshua-bengio', 'geoffrey-hinton',
  'yann-lecun', 'demis-hassabis', 'ilya-sutskever', 'dario-amodei', 'sam-altman',
  'jensen-huang', 'mark-zuckerberg', 'sundar-pichai', 'mira-murati',
  'liang-wenfeng', 'yang-zhilin', 'tang-jie', 'zhang-peng',
  'john-jumper', 'noam-shazeer', 'sergey-levine', 'hu-han', 'elon-musk',
]);
if (!years.length) throw new Error('archive/years 为空');
if (!people.length) throw new Error('archive/people 为空');
people.forEach(validatePerson);
const seenPerson = new Set();
for (const person of people) {
  if (seenPerson.has(person.id)) throw new Error('人物 id 重复：' + person.id);
  seenPerson.add(person.id);
}

const current = years.find(year => year.status === 'open') || years[years.length - 1];
writePage('year/index.html', yearPage(current));
years.forEach(year => writePage(`year/${year.year}.html`, yearPage(year)));

writePage('companies/index.html', shell({
  title: '公司档案 · AI 发展学习档案',
  base: '../',
  current: 'companies/index.html',
  kicker: 'COMPANIES',
  heading: '先看公司怎么做决定',
  lede: '前沿实验室仍是前七家。NVIDIA 与华为记算力落点：决策写在这里，能对上全景的条目链回同一条事件。数据中心的历程、GTC、产品、机架、供电和网络写在 NV 专题。',
  body: companies.map((company, index) => `<a class="entry" href="${esc(company.id)}.html"><span class="idx">${String(index + 1).padStart(2, '0')}</span>${logoChip(company, '../')}<span><h2>${esc(company.name)}</h2><p>${esc(company.summary)}</p></span></a>`).join('')
    + `<h2><span class="sec">DEFERRED</span>先不做公司全文的</h2><ul class="deferred">${JSON.parse(fs.readFileSync(path.join(ROOT, 'archive', 'coverage.json'), 'utf8')).deferred.map(item => `<li><b>${esc(item.title)}</b> ${esc(item.reason)}</li>`).join('')}</ul>`,
}));
companies.forEach(company => writePage(`companies/${company.id}.html`, companyPage(company)));

writePage('products/index.html', shell({
  title: '产品档案 · AI 发展学习档案',
  base: '../',
  current: 'products/index.html',
  kicker: 'PRODUCTS',
  heading: '产品按自己的版本往下长',
  lede: '模型发布会写进发展全景。当前还在对照的型号、开放方式和价格，写在模型页。产品自己的版本、改名和没核实的名称，写在这里。新增产品时，在 archive/products/ 放一个 JSON，再运行 npm run build。',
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

const nv = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'nv.json'), 'utf8'));
writePage('nv/index.html', nvPage(nv));

const filterButtons = [['all', '全部'], ...PERSON_TAGS.map(tag => [tag, tag])].map(([key, label], index) => {
  const pressed = index === 0 ? 'true' : 'false';
  return `<button type="button" data-filter="${esc(key)}" aria-pressed="${pressed}">${esc(label)}</button>`;
}).join('');
writePage('people/index.html', shell({
  title: '人物志 · AI 发展学习档案',
  base: '../',
  current: 'people/index.html',
  kicker: 'PEOPLE',
  heading: '人物志',
  lede: '收仍在公开做研究、教学、实验室或前沿公司决策的人。研究者、实验室创办者和关键 CEO 分栏对照：技术路线、公开判断与能对上月志的职务写在同一张卡片里。',
  mark: String(people.length).padStart(2, '0'),
  extraStyle: PEOPLE_STYLE,
  extraScript: PEOPLE_SCRIPT,
  body: `<p class="note">能对上本档案月志的职务，用来源路径。档案还没单列、但 2026 年已有本人页面或机构公告的，用外部来源，并写明哪些句子尚未交割、尚未核验。公司页明确不补职务的人，不在这里扩写。新增人物时，在 archive/people/ 放一个 JSON，再运行 npm run build。</p>
<div class="filters" role="toolbar" aria-label="按身份筛选">${filterButtons}</div>
<p class="note filter-count" aria-live="polite">${people.length} 人</p>
<div class="people-grid">${people.map(personGazetteCard).join('')}</div>`,
}));

const evals = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'evals.json'), 'utf8'));
writePage('evals/index.html', evalsPage(evals));
const evalCount = evals.groups.reduce((sum, group) => sum + group.items.length, 0);
const papers = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'papers.json'), 'utf8'));
writePage('papers/index.html', papersPage(papers));
const paperCount = papers.groups.reduce((sum, group) => sum + group.items.length, 0);
const study = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'study.json'), 'utf8'));
writePage('study/index.html', studyPage(study));
const studyCount = study.groups.reduce((sum, group) => sum + group.items.length, 0);
const practice = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'practice.json'), 'utf8'));
writePage('practice/index.html', practicePage(practice));
const practiceCount = practice.groups.reduce((sum, group) => sum + group.items.length, 0);
const models = JSON.parse(fs.readFileSync(path.join(ARCHIVE, 'models.json'), 'utf8'));
writePage('models/index.html', modelsPage(models));

console.log(`已生成年内发展 ${current.year}、公司 ${companies.length} 家、产品 ${products.length} 个、模型 ${models.models.length} 个、前沿研究 ${research.length} 个、NV 专题 1 页、人物 ${people.length} 位、评测 ${evalCount} 项、论文 ${paperCount} 篇、精进 ${studyCount} 条、实务 ${practiceCount} 条`);
