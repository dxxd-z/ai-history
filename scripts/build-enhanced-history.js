const fs = require('fs');
const path = require('path');

const targetFile = path.join(__dirname, '..', 'claude-code-history.html');
const raw = fs.readFileSync(targetFile, 'utf8');

const dataStartMarker = '/* =======================================================================\n   DATA: ERAS, VERSIONS, CAPABILITIES, MODELS, DOCS, QUIZ';
const dataEndMarker = '/* =======================================================================\n   RENDER LOGIC';

const startIdx = raw.indexOf(dataStartMarker);
const endIdx = raw.indexOf(dataEndMarker);

if (startIdx === -1 || endIdx === -1) {
  console.error('Markers not found!', { startIdx, endIdx });
  process.exit(1);
}

const dataBlock = raw.slice(startIdx, endIdx);

const newHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Claude Code 架构演进与能力边界深度解构 · v0.2 → v2.1.303</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,560;9..144,640&family=Noto+Sans+SC:wght@420;560&family=Noto+Serif+SC:wght@560;650&display=swap" rel="stylesheet">
<style>
  :root{
    --bg:#efe6d4; --bg2:#e7dcc6; --card:#f7f1e4; --card2:#e5dcc8;
    --line:#d3c6ae; --line2:#baa98d;
    --ink:#1c1914; --tx:#1c1914; --tx2:#4a4338; --tx3:#74685a;
    --acc:#9d341f; --acc2:#ba4730; --acc-soft:rgba(157,52,31,.09);
    --deep:#24352c; --deep2:#324a3e;
    --ok:#326548; --warn:#946816; --bad:#ac3737;
    --code-bg:#ece2ce;
    --serif:'Noto Serif SC','Songti SC',serif;
    --sans:'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif;
    --display:'Fraunces','Noto Serif SC',serif;
    --mono:"SF Mono",ui-monospace,Menlo,Consolas,monospace;
    --shadow:0 8px 24px -10px rgba(28,25,20,.12);
  }
  *{box-sizing:border-box;margin:0;padding:0}
  html{scroll-behavior:smooth}
  body{
    background:var(--bg);color:var(--tx);font-family:var(--sans);font-weight:420;line-height:1.75;
    -webkit-font-smoothing:antialiased;
    background-image:radial-gradient(ellipse at 8% -10%,rgba(157,52,31,.12),transparent 42%),linear-gradient(180deg,rgba(255,250,240,.55),transparent 220px);
    min-height:100vh;
  }
  body::before{
    content:'';position:fixed;inset:0;pointer-events:none;opacity:.32;
    background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='.35'/></svg>");
    mix-blend-mode:multiply;
  }
  ::selection{background:var(--acc);color:#fff}
  a{color:var(--acc);text-decoration:none}
  a:hover{text-decoration:underline}
  a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:3px}
  .wrap{max-width:1320px;margin:0 auto;padding:28px 40px 96px;position:relative}

  /* ---- TYPOGRAPHY BEST PRACTICES (Modern Web Guidance) ---- */
  h1, h2, h3, .sec-title, .dtitle, .arch-card h3, .failure-card h4, .caph h4, .doc-card-head h4, .quiz h3 {
    text-wrap: balance;
  }
  .sub, .sec-desc, .dsum, .fitem p, .failure-card p, .arch-card p, .econ-box p, .capline .what {
    text-wrap: pretty;
  }
  p, .fwhy, .expl {
    max-width: 82ch;
  }

  /* ---- STANDARD SCROLLBAR (Modern Web Guidance) ---- */
  .tl-list, .mwrap, .tabs {
    --scrollbar-thumb: var(--line2);
    --scrollbar-track: transparent;
    scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
    scrollbar-width: thin;
  }
  @supports not (scrollbar-color: auto) {
    .tl-list::-webkit-scrollbar, .mwrap::-webkit-scrollbar, .tabs::-webkit-scrollbar {
      width: 6px;
      height: 6px;
    }
    .tl-list::-webkit-scrollbar-thumb, .mwrap::-webkit-scrollbar-thumb, .tabs::-webkit-scrollbar-thumb {
      background: var(--line2);
      border-radius: 4px;
    }
    .tl-list::-webkit-scrollbar-track, .mwrap::-webkit-scrollbar-track, .tabs::-webkit-scrollbar-track {
      background: transparent;
    }
  }

  /* ---- MASTHEAD & NAV ---- */
  .masthead{display:flex;justify-content:space-between;gap:16px;align-items:flex-end;padding:0 0 14px;border-bottom:3px solid var(--ink);box-shadow:0 1px 0 var(--acc)}
  .brand{display:flex;align-items:baseline;gap:12px;color:var(--tx);text-decoration:none;font-family:var(--serif);font-weight:650;letter-spacing:.01em}
  .brandmark{font-family:var(--display);font-weight:640;font-size:1.35rem;letter-spacing:-.04em;border-bottom:2px solid var(--acc)}
  .edition{font-size:.78rem;color:var(--tx3);letter-spacing:.04em}
  .edition a{color:inherit;text-decoration:none}
  .edition a:hover{color:var(--acc)}
  .sitenav{display:flex;gap:22px;flex-wrap:wrap;padding:16px 0 0;font-family:var(--serif);font-size:.92rem}
  .sitenav a{color:var(--tx2);text-decoration:none}
  .sitenav a[aria-current="page"]{color:var(--acc);box-shadow:inset 0 -2px 0 var(--acc)}

  .crumbs{display:flex;align-items:center;gap:10px;margin:22px 0 10px;font-size:.85rem;color:var(--tx3)}
  .crumbs a{color:var(--acc);text-decoration:none}
  .crumbs a:hover{text-decoration:underline}
  .crumbs .sep{color:var(--line2)}

  /* ---- HERO ---- */
  .hero{padding:20px 0 14px}
  .eyebrow{font-family:var(--display);font-size:.78rem;letter-spacing:.16em;color:var(--acc);font-weight:560;margin-bottom:12px;display:flex;align-items:center;gap:8px}
  .eyebrow .dot{width:7px;height:7px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 3px rgba(157,52,31,.2)}
  h1{font-family:var(--serif);font-size:clamp(2.1rem,4.2vw,3.2rem);font-weight:650;letter-spacing:-.03em;line-height:1.24;color:var(--tx)}
  h1 em{font-style:normal;color:var(--acc)}
  .sub{color:var(--tx2);font-size:1.02rem;max-width:920px;line-height:1.8;margin-top:14px}
  .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:14px;margin:24px 0 10px}
  .stat{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:16px 18px;box-shadow:var(--shadow)}
  .stat .n{font-size:26px;font-weight:700;color:var(--acc);font-family:var(--display);line-height:1.15;letter-spacing:-.03em}
  .stat .l{font-size:12px;color:var(--tx3);margin-top:6px}

  /* ---- STICKY TABS HEADER ---- */
  .tabs-sticky{
    position:sticky;top:0;z-index:90;
    background:rgba(239,230,212,.94);
    backdrop-filter:blur(12px);
    -webkit-backdrop-filter:blur(12px);
    border-bottom:2px solid var(--line);
    margin:22px 0 24px;padding:6px 0 0;
    box-shadow:0 4px 16px -8px rgba(28,25,20,.1);
  }
  .tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;white-space:nowrap}
  .tab{
    padding:10px 16px;font-size:.88rem;color:var(--tx3);cursor:pointer;border:none;background:transparent;
    font-family:var(--serif);border-bottom:3px solid transparent;margin-bottom:-2px;transition:all .15s ease;
    white-space:nowrap;display:inline-flex;align-items:center;gap:6px;border-radius:4px 4px 0 0;
  }
  .tab:hover{color:var(--tx);background:rgba(255,255,255,.3)}
  .tab.active{color:var(--acc);border-bottom-color:var(--acc);font-weight:650;background:rgba(255,255,255,.5)}
  .tab-badge{
    font-size:10.5px;font-family:var(--mono);padding:1px 6px;border-radius:10px;
    background:var(--code-bg);border:1px solid var(--line);color:var(--tx2);
  }
  .tab.active .tab-badge{background:var(--acc-soft);color:var(--acc);border-color:rgba(157,52,31,.3)}

  /* ---- SECTION HEADERS ---- */
  .sec-title{font-family:var(--serif);font-size:1.55rem;font-weight:650;color:var(--tx);margin:28px 0 10px}
  .sec-desc{color:var(--tx2);font-size:.95rem;line-height:1.75;max-width:880px;margin-bottom:22px}

  /* ---- ERA CARDS ---- */
  .eras{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:18px}
  .era{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:14px 16px;cursor:pointer;
    transition:.18s;position:relative;border-left:4px solid var(--ec,var(--acc));box-shadow:var(--shadow)}
  .era:hover{background:var(--card2);border-color:var(--line2)}
  .era.active{background:var(--card2);border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}
  .era-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:4px}
  .era .ed{font-size:11px;font-family:var(--mono);color:var(--acc);letter-spacing:.05em;font-weight:600}
  .era-count{font-size:10.5px;font-family:var(--mono);color:var(--tx3);background:var(--code-bg);padding:1px 6px;border-radius:3px;border:1px solid var(--line)}
  .era .et{font-size:15px;font-weight:650;margin-bottom:4px;font-family:var(--serif);color:var(--tx)}
  .era .es{font-size:12px;color:var(--tx2);line-height:1.55}

  /* ---- FILTER BAR ---- */
  .era-filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:20px;flex-wrap:wrap;
    background:var(--card);border:1px solid var(--line);border-radius:6px;padding:10px 16px;box-shadow:var(--shadow)}
  .filter-label{font-size:.8rem;font-family:var(--display);color:var(--tx3);letter-spacing:.08em;font-weight:600}
  .filter-pills{display:flex;gap:6px;flex-wrap:wrap}
  .filter-pill{background:transparent;border:1px solid var(--line);color:var(--tx2);padding:4px 12px;border-radius:4px;
    font-size:12px;cursor:pointer;font-family:var(--sans);font-weight:550;transition:.15s}
  .filter-pill:hover{border-color:var(--acc);color:var(--acc);background:var(--bg)}
  .filter-pill.active{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:600}

  /* ---- MASTER-DETAIL SPLIT GRID ---- */
  .journey-split{display:grid;grid-template-columns:410px 1fr;gap:26px;align-items:start}

  /* ---- LEFT COLUMN: TIMELINE NAVIGATOR ---- */
  .journey-nav{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:16px;box-shadow:var(--shadow)}

  /* SEARCH & JUMP BAR */
  .search-wrap{position:relative;margin-bottom:10px}
  .search-input{
    width:100%;background:var(--bg);border:1px solid var(--line);border-radius:5px;
    padding:8px 32px 8px 12px;font-size:12.5px;font-family:var(--sans);color:var(--tx);
    outline:none;transition:border-color .15s,box-shadow .15s;
  }
  .search-input:focus{border-color:var(--acc);box-shadow:0 0 0 2px rgba(157,52,31,.15);background:#fff}
  .search-clear{
    position:absolute;right:8px;top:50%;transform:translateY(-50%);
    background:none;border:none;font-size:13px;color:var(--tx3);cursor:pointer;padding:4px;line-height:1;
  }
  .search-clear:hover{color:var(--acc)}

  .quick-jumps{display:flex;gap:6px;margin-bottom:12px;flex-wrap:wrap}
  .jump-btn{
    font-size:11px;padding:2px 7px;background:transparent;border:1px dashed var(--line);
    border-radius:3px;color:var(--tx3);cursor:pointer;transition:all .15s;font-family:var(--sans);
  }
  .jump-btn:hover{border-color:var(--acc);color:var(--acc);background:var(--bg)}

  .nav-toolbar{display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--line)}
  .nav-count{font-family:var(--display);font-weight:650;color:var(--acc);font-size:12.5px}
  .kbd-hint{font-size:11px;color:var(--tx3);display:inline-flex;align-items:center;gap:3px}
  kbd{font-family:var(--mono);background:var(--code-bg);border:1px solid var(--line);border-radius:3px;padding:1px 4px;font-size:10px;box-shadow:0 1px 0 rgba(0,0,0,.1)}

  .tl-list{display:flex;flex-direction:column;gap:9px;max-height:calc(100vh - 200px);overflow-y:auto;padding-right:4px}

  /* ---- COMPACT VERSION CARD ---- */
  .tl-card{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:12px 14px;cursor:pointer;transition:.15s;position:relative}
  .tl-card:hover{background:var(--card2);border-color:var(--line2)}
  .tl-card.active{background:var(--card2);border-color:var(--acc);box-shadow:0 0 0 1px var(--acc);border-left:4px solid var(--acc)}
  .tl-card.major::after{content:"重大里程碑";position:absolute;right:10px;top:10px;font-size:9.5px;color:var(--acc);
    background:var(--acc-soft);border:1px solid rgba(157,52,31,.25);padding:1px 5px;border-radius:3px;font-family:var(--mono);font-weight:600}
  
  .tl-card-top{display:flex;align-items:center;gap:7px;margin-bottom:6px;flex-wrap:wrap;padding-right:60px}
  .date-badge{font-family:var(--mono);font-size:11.5px;color:var(--tx3);background:var(--code-bg);
    padding:2px 7px;border-radius:3px;border:1px solid var(--line);font-weight:600;white-space:nowrap}
  .tl-card.active .date-badge{color:var(--acc);border-color:rgba(157,52,31,.3)}
  .ver-badge{font-family:var(--mono);font-size:12.5px;color:var(--acc);font-weight:650;white-space:nowrap}
  .model-pill{font-size:10px;font-family:var(--mono);color:var(--deep);background:rgba(36,53,44,.08);
    border:1px solid rgba(36,53,44,.2);padding:1px 5px;border-radius:3px;font-weight:600;white-space:nowrap}
  .tl-card-title{font-size:14px;font-weight:650;color:var(--tx);font-family:var(--serif);margin-bottom:4px;line-height:1.42}
  .tl-card-desc{font-size:12px;color:var(--tx2);line-height:1.55;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .tl-card-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}
  .tag{font-size:10.5px;padding:1px 6px;border-radius:3px;background:var(--bg);border:1px solid var(--line);color:var(--tx3);font-family:var(--mono)}

  /* ---- RIGHT COLUMN: STICKY DETAIL VIEW ---- */
  .journey-detail{position:sticky;top:68px}
  .detail{background:var(--card);border:1px solid var(--line);border-radius:8px;overflow:hidden;box-shadow:var(--shadow)}
  .dhead{padding:24px 28px 18px;border-bottom:1px solid var(--line);
    background:linear-gradient(180deg,rgba(255,255,255,.4),transparent)}
  .dhead-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:12px;flex-wrap:wrap}
  .dver{font-family:var(--mono);font-size:13.5px;color:var(--acc);font-weight:650;letter-spacing:.04em}
  .dnav{display:flex;gap:6px;align-items:center}
  .navb{height:30px;padding:0 12px;border-radius:4px;border:1px solid var(--line);background:var(--bg);color:var(--tx2);
    cursor:pointer;font-size:12px;font-family:var(--sans);font-weight:550;transition:.15s;display:inline-flex;align-items:center;gap:4px}
  .navb:hover:not(:disabled){border-color:var(--acc);color:var(--acc);background:var(--card)}
  .navb:disabled{opacity:.35;cursor:not-allowed}
  .copy-btn{height:30px;padding:0 10px;border-radius:4px;border:1px solid var(--line);background:var(--bg);color:var(--tx2);
    cursor:pointer;font-size:12px;font-family:var(--sans);font-weight:550;transition:.15s;display:inline-flex;align-items:center;gap:4px}
  .copy-btn:hover{border-color:var(--acc);color:var(--acc)}

  .dtitle{font-size:22px;font-family:var(--serif);font-weight:650;margin:0 0 8px;letter-spacing:-.02em;color:var(--tx)}
  .dmeta{display:flex;gap:14px;flex-wrap:wrap;color:var(--tx3);font-size:12px;margin-bottom:10px}
  .dmeta b{color:var(--tx);font-weight:600}
  .dsum{color:var(--tx2);font-size:14px;line-height:1.75;max-width:880px;margin:0}

  .dbody{padding:4px 28px 24px}
  .sec{padding:18px 0;border-bottom:1px dashed var(--line)}
  .sec:last-child{border-bottom:none}
  .sh{font-size:11px;font-family:var(--display);letter-spacing:.14em;color:var(--acc);margin-bottom:14px;font-weight:600;text-transform:uppercase}
  .fitem{display:grid;grid-template-columns:38px 1fr;gap:15px;margin-bottom:16px}
  .fitem:last-child{margin-bottom:0}
  .ficon{width:36px;height:36px;border-radius:6px;background:var(--code-bg);border:1px solid var(--line);
    display:flex;align-items:center;justify-content:center;font-size:18px}
  .fitem-header{display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:4px}
  .fitem h5{margin:0;font-size:15px;font-weight:650;font-family:var(--serif);color:var(--tx)}
  .fitem p{margin:0 0 8px;color:var(--tx2);font-size:13px;line-height:1.68}
  .fwhy{background:var(--code-bg);border:1px solid var(--line);border-radius:6px;padding:11px 14px;
    font-size:12.5px;line-height:1.7;color:var(--tx2)}
  .fwhy b{color:var(--acc);font-weight:600}
  .fwhy code,.fitem code{background:rgba(255,255,255,.7);padding:2px 6px;border-radius:4px;color:var(--acc);
    font-family:var(--mono);font-size:12px;border:1px solid var(--line)}

  /* ---- OFFICIAL DOC BADGE ---- */
  .doc-link{display:inline-flex;align-items:center;gap:4px;font-size:11px;padding:3px 8px;border-radius:4px;
    background:var(--acc-soft);color:var(--acc);border:1px solid rgba(157,52,31,.3);
    text-decoration:none;font-family:var(--mono);font-weight:600;transition:.15s}
  .doc-link:hover{background:var(--acc);color:#fff;border-color:var(--acc);text-decoration:none}

  /* ---- ARCHITECTURE & DEEP DIVE CARDS ---- */
  .arch-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:18px;margin-bottom:34px}
  .arch-card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:24px;box-shadow:var(--shadow)}
  .arch-card .arch-num{font-family:var(--display);font-size:1.8rem;color:var(--acc);font-weight:600;line-height:1;margin-bottom:8px}
  .arch-card h3{font-family:var(--serif);font-size:1.25rem;font-weight:650;margin-bottom:10px;color:var(--tx)}
  .arch-card p{color:var(--tx2);font-size:13.5px;line-height:1.75;margin-bottom:14px}
  .arch-point{background:var(--code-bg);border-left:3px solid var(--acc);padding:10px 14px;border-radius:0 6px 6px 0;margin-bottom:10px;font-size:13px;line-height:1.65;color:var(--tx2)}
  .arch-point b{color:var(--tx);font-weight:600}

  /* ---- FAILURE BOUNDARY MATRIX ---- */
  .failure-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:16px;margin-bottom:34px}
  .failure-card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:22px;border-top:3px solid var(--bad);box-shadow:var(--shadow)}
  .failure-tag{display:inline-block;font-size:10.5px;font-family:var(--mono);color:var(--bad);background:rgba(172,55,55,.1);border:1px solid rgba(172,55,55,.25);padding:1px 6px;border-radius:3px;margin-bottom:8px;font-weight:600}
  .failure-card h4{font-family:var(--serif);font-size:1.15rem;font-weight:650;color:var(--tx);margin-bottom:8px}
  .failure-card p{color:var(--tx2);font-size:13px;line-height:1.7;margin-bottom:10px}
  .failure-card .mitigation{background:rgba(50,101,72,.08);border:1px solid rgba(50,101,72,.25);border-radius:5px;padding:8px 12px;font-size:12.5px;color:var(--ok);line-height:1.6}
  .failure-card .mitigation b{color:var(--ok)}

  /* ---- ECONOMICS BREAKDOWN & INTERACTIVE SIMULATOR ---- */
  .econ-wrap{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:24px;margin-bottom:34px;box-shadow:var(--shadow)}
  .econ-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px;margin-top:16px}
  .econ-box{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:16px}
  .econ-box h5{font-family:var(--serif);font-size:15px;color:var(--tx);font-weight:650;margin-bottom:6px}
  .econ-box p{color:var(--tx2);font-size:13px;line-height:1.65}
  .econ-box .price-tag{font-family:var(--mono);font-size:14px;color:var(--acc);font-weight:650;margin:6px 0}

  /* SIMULATOR WIDGET */
  .sim-widget{background:var(--code-bg);border:1px solid var(--line2);border-radius:8px;padding:22px;margin:24px 0 10px}
  .sim-head{margin-bottom:16px}
  .sim-head h4{font-family:var(--serif);font-size:1.15rem;font-weight:650;color:var(--tx);margin-bottom:4px}
  .sim-head p{font-size:13px;color:var(--tx2);line-height:1.6}
  .sim-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:18px;margin-bottom:20px;background:var(--bg);padding:16px;border-radius:6px;border:1px solid var(--line)}
  .sim-ctrl label{display:block;font-size:12px;font-family:var(--display);color:var(--tx3);letter-spacing:.06em;font-weight:600;margin-bottom:8px}
  .sim-chips{display:flex;gap:6px;flex-wrap:wrap}
  .sim-chip{font-size:12px;padding:5px 11px;border-radius:4px;border:1px solid var(--line);background:var(--card);color:var(--tx2);cursor:pointer;font-family:var(--mono);transition:.15s}
  .sim-chip:hover{border-color:var(--acc);color:var(--acc)}
  .sim-chip.active{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:600}
  .sim-slider-row{display:flex;align-items:center;gap:12px}
  .sim-range{flex:1;accent-color:var(--acc);cursor:pointer}
  .sim-val{font-family:var(--mono);font-weight:700;color:var(--acc);font-size:14px;min-width:44px}
  .sim-results{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
  .sim-res-card{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:14px;text-align:center}
  .sim-res-model{font-family:var(--serif);font-weight:650;font-size:14px;color:var(--tx);margin-bottom:6px}
  .sim-res-price{font-family:var(--mono);font-size:22px;font-weight:700;color:var(--acc);line-height:1.1}
  .sim-res-sub{font-size:11px;color:var(--tx3);margin-top:4px}
  .sim-res-save{font-size:12px;color:var(--ok);background:rgba(50,101,72,.1);border:1px solid rgba(50,101,72,.25);padding:2px 6px;border-radius:3px;margin-top:8px;font-weight:600}

  /* ---- CAPABILITY GRID & FILTER ---- */
  .caps-filter-bar{display:flex;align-items:center;gap:8px;margin-bottom:20px;flex-wrap:wrap;background:var(--card);padding:10px 16px;border-radius:6px;border:1px solid var(--line)}
  .caps-pill{background:transparent;border:1px solid var(--line);color:var(--tx2);padding:4px 12px;border-radius:4px;font-size:12px;cursor:pointer;font-family:var(--sans);font-weight:550;transition:.15s}
  .caps-pill:hover{border-color:var(--acc);color:var(--acc)}
  .caps-pill.active{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:600}

  .capgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:16px;margin-bottom:34px}
  .cap{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:20px;box-shadow:var(--shadow)}
  .caph{display:flex;align-items:center;gap:12px;margin-bottom:14px;border-bottom:1px solid var(--line);padding-bottom:12px}
  .caph .ci{width:36px;height:36px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:18px;background:var(--code-bg);border:1px solid var(--line)}
  .caph h4{margin:0;font-size:16px;font-weight:650;font-family:var(--serif);color:var(--tx)}
  .caph .cs2{font-size:11px;color:var(--tx3);font-family:var(--display);margin-top:2px;letter-spacing:.08em}
  .capline{display:flex;gap:10px;padding:9px 0;border-bottom:1px dashed var(--line);font-size:13px;align-items:flex-start}
  .capline:last-child{border-bottom:none}
  .capline .when{font-family:var(--mono);font-size:11px;color:var(--acc);min-width:80px;flex-shrink:0;padding-top:1px;font-weight:600}
  .capline .what{color:var(--tx2);line-height:1.6;flex:1}
  .capline .what b{color:var(--tx);font-weight:650}

  /* ---- MODEL TABLE ---- */
  .mwrap{overflow-x:auto;margin-bottom:34px;border:1px solid var(--line);border-radius:6px;background:var(--card);box-shadow:var(--shadow)}
  table{width:100%;border-collapse:collapse;font-size:13.5px;min-width:640px}
  thead th{background:var(--card2);text-align:left;padding:13px 16px;font-size:11px;font-family:var(--display);
    letter-spacing:.1em;color:var(--tx);text-transform:uppercase;border-bottom:1px solid var(--line);font-weight:600}
  tbody td{padding:12px 16px;border-bottom:1px solid var(--line);color:var(--tx2);vertical-align:top}
  tbody tr:last-child td{border-bottom:none}
  tbody tr:hover td{background:var(--bg)}
  .mname{font-family:var(--mono);color:var(--tx);font-weight:650}
  .mctx{font-family:var(--mono);font-size:12px;color:var(--deep);font-weight:600}
  .mprice{font-family:var(--mono);font-size:12px;color:var(--acc);font-weight:600}
  .mdef{font-size:11px;color:#fff;background:var(--ok);padding:2px 7px;border-radius:3px;font-weight:600}

  /* ---- DOCS DIRECTORY TAB ---- */
  .doc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(350px,1fr));gap:16px;margin-bottom:34px}
  .doc-card{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:20px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow)}
  .doc-card:hover{border-color:var(--line2);background:var(--card2)}
  .doc-card-head{display:flex;justify-content:space-between;align-items:center;gap:10px}
  .doc-card-head h4{margin:0;font-size:16px;color:var(--tx);font-weight:650;font-family:var(--serif)}
  .doc-card p{margin:0;color:var(--tx2);font-size:13px;line-height:1.68}
  .cmd-box{display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--code-bg);padding:6px 10px;border-radius:4px;border:1px solid var(--line)}
  .cmd-box code{font-family:var(--mono);font-size:12px;color:var(--acc);word-break:break-all}
  .cmd-copy-btn{background:none;border:none;font-size:11px;color:var(--tx3);cursor:pointer;font-family:var(--sans);padding:2px 6px;border-radius:3px;border:1px solid transparent;transition:.15s;flex-shrink:0}
  .cmd-copy-btn:hover{color:var(--acc);border-color:var(--line2);background:var(--bg)}
  .doc-card-foot{display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:10px;border-top:1px dashed var(--line);font-size:11.5px;color:var(--tx3)}

  /* ---- QUIZ ---- */
  .quiz{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:28px 30px;margin-bottom:34px;box-shadow:var(--shadow)}
  .quiz h3{margin:0 0 6px;font-size:21px;font-family:var(--serif);font-weight:650}
  .quiz .lead{color:var(--tx2);font-size:14px;margin:0 0 18px}
  
  .quiz-progress-wrap{background:var(--bg);height:8px;border-radius:4px;overflow:hidden;margin-bottom:22px;border:1px solid var(--line)}
  .quiz-progress-bar{height:100%;width:0%;background:var(--acc);transition:width .25s ease}

  .qc{background:var(--bg);border:1px solid var(--line);border-radius:6px;padding:18px 20px;margin-bottom:14px}
  .qn{font-size:11px;color:var(--acc);font-family:var(--display);letter-spacing:.12em;font-weight:600}
  .qt{font-size:15.5px;margin:6px 0 12px;line-height:1.55;font-weight:650;font-family:var(--serif);color:var(--tx)}
  .opts{display:grid;gap:8px}
  .opt{display:flex;gap:12px;align-items:flex-start;padding:11px 14px;background:var(--card);border:1px solid var(--line);
    border-radius:5px;cursor:pointer;font-size:13.5px;color:var(--tx2);transition:.14s}
  .opt:hover{border-color:var(--acc);color:var(--tx)}
  .opt .ltr{width:22px;height:22px;border-radius:4px;background:var(--code-bg);border:1px solid var(--line);
    display:flex;align-items:center;justify-content:center;font-size:11.5px;font-family:var(--mono);color:var(--tx3);flex-shrink:0;margin-top:1px}
  .opt.done{cursor:default}
  .opt.right{border-color:var(--ok);background:rgba(50,101,72,.1);color:var(--tx)}
  .opt.right .ltr{background:var(--ok);color:#fff;border-color:var(--ok)}
  .opt.wrong{border-color:var(--bad);background:rgba(172,55,55,.1)}
  .opt.wrong .ltr{background:var(--bad);color:#fff;border-color:var(--bad)}
  .expl{display:none;margin-top:12px;padding:12px 14px;background:var(--code-bg);border:1px solid var(--line);
    border-radius:5px;font-size:13px;line-height:1.7;color:var(--tx2)}
  .expl.show{display:block}
  .expl b{color:var(--acc);font-weight:600}
  
  .sbar{display:flex;justify-content:space-between;align-items:center;background:var(--card);border:1px solid var(--line);
    border-radius:6px;padding:14px 20px;margin-top:18px}
  .sc-group{display:flex;align-items:baseline;gap:8px}
  .sc{font-size:27px;font-weight:700;color:var(--acc);font-family:var(--display)}
  .sc-rate{font-size:13px;color:var(--ok);font-family:var(--mono);font-weight:600}
  .rst{background:transparent;border:1px solid var(--line);color:var(--tx2);padding:8px 14px;border-radius:4px;
    cursor:pointer;font-size:13px;font-family:inherit;transition:.15s}
  .rst:hover{border-color:var(--acc);color:var(--acc)}

  .foot{margin-top:44px;padding-top:20px;border-top:1px solid var(--line);font-size:12px;color:var(--tx3);
    text-align:center;line-height:1.8}
  .foot a{color:var(--tx2);text-decoration:none;border-bottom:1px dashed var(--line2)}
  .foot a:hover{color:var(--acc)}

  /* MOBILE VIEW TOGGLE */
  .mobile-view-toggle{display:none;margin-bottom:12px;gap:8px}
  .mobile-view-btn{flex:1;padding:8px;font-size:13px;border-radius:5px;border:1px solid var(--line);background:var(--card);color:var(--tx2);cursor:pointer;font-family:var(--sans)}
  .mobile-view-btn.active{background:var(--acc);color:#fff;border-color:var(--acc);font-weight:600}

  @media (max-width:960px){
    .wrap{padding:20px 18px 60px}
    h1{font-size:26px}
    .journey-split{grid-template-columns:1fr}
    .journey-detail{position:static;margin-top:16px}
    .tl-list{max-height:420px}
    .mobile-view-toggle{display:flex}
  }
</style>
</head>
<body>
<div class="wrap">

  <header class="masthead">
    <a class="brand" href="index.html"><span class="brandmark">AI</span> 发展学习档案</a>
    <span class="edition"><a href="products/claude-code.html">Claude Code 架构深度解构</a> · 2025–2026</span>
  </header>
  <nav class="sitenav" aria-label="档案分区">
    <a href="ai-history.html">全景</a>
    <a href="year/index.html">年内</a>
    <a href="companies/index.html">公司</a>
    <a href="nv/index.html">NV</a>
    <a href="products/index.html" aria-current="page">产品</a>
    <a href="research/index.html">前沿</a>
    <a href="people/index.html">人物</a>
    <a href="evals/index.html">评测</a>
    <a href="papers/index.html">论文</a>
    <a href="study/index.html">精进</a>
    <a href="practice/index.html">实务</a>
  </nav>

  <nav class="crumbs">
    <a href="products/claude-code.html">← 返回 Claude Code 产品档案</a>
    <span class="sep">/</span>
    <a href="products/index.html">产品档案</a>
    <span class="sep">/</span>
    <a href="index.html">档案首页</a>
  </nav>

  <section class="hero">
    <div class="eyebrow"><span class="dot"></span>EXPERT ARCHITECTURAL DOSSIER · 系统架构与能力边界解构</div>
    <h1>Claude Code 架构演进与能力边界深度解构<br/><em>从终端代理到 Agent 操作系统（v0.2 → v2.1.303）</em></h1>
    <p class="sub">穿透发布日志与公关话术，从系统架构与编译器工程第一性原理出发，系统解构 Claude Code 的底层状态机演变、物理瓶颈突破（注意力衰退、Prompt Cache 击穿、超过 128MB 的图片来源拒绝）、失效操作包线以及跨云多代理的算力经济学实证。</p>
    <div class="stats">
      <div class="stat"><div class="n">4 代</div><div class="l">Agent OS 架构跨越</div></div>
      <div class="stat"><div class="n">400+</div><div class="l">追踪提交与发布版本</div></div>
      <div class="stat"><div class="n">v2.1.303</div><div class="l">当前最新版本（可靠性补丁）</div></div>
      <div class="stat"><div class="n">4 维</div><div class="l">实证边界与失效包线</div></div>
      <div class="stat"><div class="n">100%</div><div class="l">系统调用直链权威规范</div></div>
    </div>
  </section>

  <!-- STICKY TABS BAR -->
  <nav class="tabs-sticky" aria-label="核心专栏导航">
    <div class="tabs">
      <button class="tab active" data-m="journey"><span>🗺 演进旅程</span><span class="tab-badge" id="badge-journey">28</span></button>
      <button class="tab" data-m="arch"><span>🏛 架构解构</span><span class="tab-badge">4代</span></button>
      <button class="tab" data-m="bound"><span>⚡ 失效包线</span><span class="tab-badge">4项</span></button>
      <button class="tab" data-m="econ"><span>💰 算力经济</span><span class="tab-badge">推演器</span></button>
      <button class="tab" data-m="caps"><span>🧩 能力地图</span><span class="tab-badge" id="badge-caps">8类</span></button>
      <button class="tab" data-m="models"><span>🤖 模型谱系</span><span class="tab-badge">11款</span></button>
      <button class="tab" data-m="docs"><span>📖 官方规约</span><span class="tab-badge">18部</span></button>
      <button class="tab" data-m="quiz"><span>🧠 架构测验</span><span class="tab-badge">8题</span></button>
    </div>
  </nav>

  <!-- TAB 1: JOURNEY (Master-Detail) -->
  <section id="v-journey">
    <div class="eras" id="eras"></div>

    <div class="era-filter-bar">
      <span class="filter-label">阶段快速筛选：</span>
      <div class="filter-pills" id="filter-pills"></div>
    </div>

    <div class="mobile-view-toggle">
      <button class="mobile-view-btn active" id="mob-btn-list">📋 版本列表清单</button>
      <button class="mobile-view-btn" id="mob-btn-detail">📖 当前版本详情</button>
    </div>

    <div class="journey-split">
      <aside class="journey-nav" id="pane-list">
        <div class="search-wrap">
          <input type="text" id="ver-search" class="search-input" placeholder="🔍 搜索版本、代号、特性 (如: v2.1, Auto Mode, 128MB)..." />
          <button id="search-clear" class="search-clear" style="display:none" title="清空搜索">✕</button>
        </div>

        <div class="quick-jumps">
          <button class="jump-btn" data-target="latest">⚡ 最新 v2.1.303</button>
          <button class="jump-btn" data-target="v2.0">📦 2.0 自主化</button>
          <button class="jump-btn" data-target="v1.0">🎉 1.0 GA</button>
          <button class="jump-btn" data-target="v0.2">🚪 最初起点</button>
        </div>

        <div class="nav-toolbar">
          <span class="nav-count" id="nav-count">显示 28 个版本</span>
          <span class="kbd-hint"><kbd>↑</kbd><kbd>↓</kbd> 切换 · <kbd>/</kbd> 搜索</span>
        </div>
        <div class="tl-list" id="tl"></div>
      </aside>

      <main class="journey-detail" id="pane-detail">
        <div class="detail" id="detail"></div>
      </main>
    </div>
  </section>

  <!-- TAB 2: ARCHITECTURE (The Agent OS) -->
  <section id="v-arch" style="display:none">
    <h2 class="sec-title">第一性原理：Claude Code 的 Agent OS 架构演进</h2>
    <p class="sec-desc">Claude Code 的本质不是一个普通的 CLI 辅助工具，而是一个寄生在宿主操作系统终端上的「分布式 Agent 操作微系统（Agent Micro-OS）」。19 个月内，它经历了四代核心系统调用模型的范式转移：</p>
    
    <div class="arch-grid">
      <div class="arch-card">
        <div class="arch-num">01</div>
        <h3>原始 REPL 代理期 (v0.2.x)</h3>
        <p>单线程、单上下文阻塞循环。Agent 通过基础 Tool Use 接收 stdin/stdout，所有指令直接堆叠进单一上下文，极易在 5 轮以上交互中产生指令漂移。</p>
        <div class="arch-point"><b>核心瓶颈</b>：不可逆的破坏性命令无法拦截，一次误操作即导致工作区报废。</div>
        <div class="arch-point"><b>系统调用</b>：基础的 Read / Write / Bash 进程拉起，缺乏确定性反馈。</div>
      </div>

      <div class="arch-card">
        <div class="arch-num">02</div>
        <h3>确定性基础设施奠基 (v1.0.x)</h3>
        <p>引入 Hooks 信号中断系统与 MCP 设备总线驱动。工具执行从「黑盒无感」转变为可被开发者定义的信号拦截网，建立跨平台运行基线。</p>
        <div class="arch-point"><b>关键突破</b>：Hooks 将 Agent 与本地 CI/Linter 绑定，形成自动代码自愈闭环。</div>
        <div class="arch-point"><b>系统总线</b>：Model Context Protocol (MCP) 成为通用外设驱动标准。</div>
      </div>

      <div class="arch-card">
        <div class="arch-num">03</div>
        <h3>事务时光机与多进程调度 (v2.0.x)</h3>
        <p>Checkpoints（写时快照机制）将软件工程的试错成本降到零。Subagents 引入类似操作系统进程树模型，支持派生独立工作线程并发推进任务。</p>
        <div class="arch-point"><b>系统状态机</b>：连按两次 Esc 触发状态回滚，实现对话状态与文件系统的原子性还原。</div>
        <div class="arch-point"><b>扩展架构</b>：重构为原生 VS Code 扩展与 Claude Agent SDK，平台级解耦。</div>
      </div>

      <div class="arch-card">
        <div class="arch-num">04</div>
        <h3>可编程 Agent 与自治隔离期 (v2.1.x)</h3>
        <p><code>context: fork</code> 与 Agent Skills 2.0 规范让技能从提示词升格为具备权限边界的可执行程序包。引入 Ultracode 动态任务流编排与服务端/端侧双层 Auto Mode 智能风控。版本线收到 v2.1.303，该版官方 changelog 只有可靠性修复。</p>
        <div class="arch-point"><b>注意力隔离</b>：子任务在独立 200K 上下文中执行脏活，彻底消除主会话注意力退化。</div>
        <div class="arch-point"><b>治理机制</b>：<code>availableModelsMatch</code> 与端侧分类器分离，实现企业级策略管控。</div>
      </div>
    </div>
  </section>

  <!-- TAB 3: FAILURE BOUNDARIES -->
  <section id="v-bound" style="display:none">
    <h2 class="sec-title">实证失效包线：Claude Code 的能力物理边界</h2>
    <p class="sec-desc">没有无所不能的 AI 研发系统。顶尖系统专家通过对底层运行日志与评测集的逆向分析，确认了 Claude Code 在当前体系架构下的 4 大物理硬边界与必然失效场景：</p>

    <div class="failure-grid">
      <div class="failure-card">
        <span class="failure-tag">BLIND SPOT · 认知盲区</span>
        <h4>1. 跨微服务隐式依赖与反射调用盲区</h4>
        <p>当项目大量依赖动态反射、元编程、跨 RPC 隐式服务通信或跨 Git 仓库契约时，AST 静态分析工具与 Grep 检索无法构建正确的调用图谱。Agent 会在第 3 轮工具调用后误判模块无关性，产生破坏性错误推断。</p>
        <div class="mitigation"><b>工程缓解对策</b>：必须在 CLAUDE.md 中显式声明模块依赖字典，禁止 Agent 自行推测跨服务签名。</div>
      </div>

      <div class="failure-card">
        <span class="failure-tag">DEGRADATION · 语义退化</span>
        <h4>2. Prompt Cache 缓存击穿与注意力衰退 (Context Rotting)</h4>
        <p>虽然支持 1M 百万 Token，但在持续多轮的大型重构中，大量编译输出、测试 Trace 会迅速把有效指令推挤至注意力死角。一旦会话中途新增 MCP 工具或动态环境变量，前缀 Prompt Cache 将彻底失效，导致延迟骤增 5 倍且成本暴增。</p>
        <div class="mitigation"><b>系统级防御</b>：Environment variables 写明 Idle compaction 自 v2.1.290 起对达到条件的会话默认开启，v2.1.302 在 <code>/config</code> 增加开关；<code>context: fork</code> 则把脏活留在子上下文。</div>
      </div>

      <div class="failure-card">
        <span class="failure-tag">RACE CONDITION · 竞态死锁</span>
        <h4>3. 非幂等命令并发竞争与锁死</h4>
        <p>当 Dynamic Workflows 编排数十个 Subagent 并行执行时，若子智能体共享未加文件锁的配置文件（如 <code>package.json</code> 或共享 DB 迁移），将产生经典的分布式写入竞态条件。曾多次导致会话异常挂起或留下 <code>.tmp</code> 垃圾锁。</p>
        <div class="mitigation"><b>v2.1.302 修复实证</b>：官方在 v2.1.302 紧急修补了配置异步持久化落盘机制，防止子进程提前退出导致状态丢失。</div>
      </div>

      <div class="failure-card">
        <span class="failure-tag">CRITICAL · 物理内存保护</span>
        <h4>4. Read 对超大图片来源的内存保护</h4>
        <p>旧版 Read 会把任意大小的图片，或名字像图片的管道与设备，整份读进内存。</p>
        <div class="mitigation"><b>v2.1.302 的范围</b>：官方 changelog 写的是超过 <b>128 MB 的图片来源</b>会被拒绝。这不是对所有文本文件的体积上限。</div>
      </div>
    </div>
  </section>

  <!-- TAB 4: ECONOMICS -->
  <section id="v-econ" style="display:none">
    <h2 class="sec-title">算力经济学：Token 成本梯度与云平台博弈</h2>
    <p class="sec-desc">Agent 工具的每一次技术决策，底层本质都是算力成本与响应延迟的妥协。通过剖析 Anthropic 的定价策略与云端分流逻辑，揭示其背后的算力博弈：</p>

    <div class="econ-wrap">
      <h3 style="font-family:var(--serif);font-size:1.2rem;color:var(--tx);margin-bottom:8px">1. 模型调用矩阵与缓存经济学</h3>
      <p style="color:var(--tx2);font-size:13.5px;line-height:1.7">
        在长链路研发中，常规调用的成本极高，但 Anthropic 引入了基于 Prompt Cache 的长寿命缓存定价机制。对于百万上下文代码库，缓存命中读取费用低至 $0.20/Mtok，相当于原价的 1/20 到 1/100：
      </p>

      <!-- INTERACTIVE SIMULATOR WIDGET -->
      <div class="sim-widget">
        <div class="sim-head">
          <h4>🧮 动态研发成本与 Prompt Cache 经济学推演器</h4>
          <p>选择工程代码上下文规模与缓存命中率，实时测算生产环境单次推理与 20 轮连续研发会话的成本与降本倍率：</p>
        </div>
        <div class="sim-controls">
          <div class="sim-ctrl">
            <label>1. 项目工程代码上下文规模 (Tokens)：</label>
            <div class="sim-chips" id="sim-chips">
              <button class="sim-chip" data-tok="50000">50K (轻量应用)</button>
              <button class="sim-chip active" data-tok="200000">200K (标准工程)</button>
              <button class="sim-chip" data-tok="500000">500K (大型 Monorepo)</button>
              <button class="sim-chip" data-tok="1000000">1M (百万极限窗口)</button>
            </div>
          </div>
          <div class="sim-ctrl">
            <label>2. Prompt Cache 缓存命中率：</label>
            <div class="sim-slider-row">
              <input type="range" id="sim-slider" min="0" max="95" step="5" value="80" class="sim-range" />
              <span class="sim-val" id="sim-val">80%</span>
            </div>
          </div>
        </div>
        <div class="sim-results" id="sim-results"></div>
      </div>

      <div class="econ-grid">
        <div class="econ-box">
          <h5>Claude Sonnet 5.5 (主力通用)</h5>
          <div class="price-tag">输入 $2.00 · 输出 $10.00 / Mtok</div>
          <p>缓存读取仅 <b>$0.20/Mtok</b>，写入 $3.75。性价比极高，适合日常 90% 的连续代码编辑与单元测试。</p>
        </div>

        <div class="econ-box">
          <h5>Claude Opus 5.5 (高阶推理)</h5>
          <div class="price-tag">输入 $4.00 · 输出 $20.00 / Mtok</div>
          <p>比 Sonnet 贵 2~3 倍。原生 1M 上下文，适合全局系统架构设计、复杂 Monorepo 迁移与深度 Debug。</p>
        </div>

        <div class="econ-box">
          <h5>Claude Fable 5 / 5.1 (超限算力)</h5>
          <div class="price-tag">顶尖超大参数档位（显式声明）</div>
          <p>针对极限难题的高算力模型。单次推理成本极高，通常仅在 Ultracode 极限攻坚模式下按需调用。</p>
        </div>
      </div>

      <div style="margin-top:24px;padding-top:16px;border-top:1px dashed var(--line)">
        <h4 style="font-family:var(--serif);font-size:15px;color:var(--tx);margin-bottom:8px">2. 为什么在 v2.1.302 允许端侧独立配置 Auto Mode 模型？</h4>
        <p style="color:var(--tx2);font-size:13px;line-height:1.75">
          在早期版本中，Auto Mode 权限风控会调用云端大模型做分类，不仅耗费宝贵的主模型配额，在私有化或高隔离内网部署时还带来了额外的外联开销。<br/>
          v2.1.302 changelog 增加了 <code>CLAUDE_CODE_AUTO_MODE_MODEL</code>，用来选择客户端 Auto Mode 分类器的模型，且明确不改变服务端 Auto Mode 的模型。2026-10-18 的 Environment variables 与 Configure auto mode 还没有这个名字，所以这里只记 changelog 原文，不外推延迟或费用降幅。
        </p>
      </div>
    </div>
  </section>

  <!-- TAB 5: CAPABILITIES MAP -->
  <section id="v-caps" style="display:none">
    <div class="caps-filter-bar">
      <span class="filter-label">维度快速筛选：</span>
      <div id="caps-pills" style="display:flex;gap:6px;flex-wrap:wrap"></div>
    </div>
    <div class="capgrid" id="capgrid"></div>
  </section>

  <!-- TAB 6: MODELS SPECTRUM -->
  <section id="v-models" style="display:none">
    <div class="mwrap">
      <table>
        <thead><tr><th>模型</th><th>上线时间</th><th>上下文</th><th>价格 / Mtok</th><th>成为默认</th></tr></thead>
        <tbody id="mtbody"></tbody>
      </table>
    </div>
    <div class="cap" style="margin-bottom:34px">
      <div class="caph"><div class="ci">⚠️</div><div><h4>为什么"默认模型"变了这么多次</h4><div class="cs2">THE MODEL CHURN</div></div></div>
      <p style="color:var(--tx2);font-size:13.5px;line-height:1.75;margin:0">
        20 个月里默认模型经历了多次切换：Opus 4.7 → Opus 4.8 → Sonnet 5 → Opus 5.5 / Sonnet 5.5。每次换默认，Pro / Max / Team / Enterprise 各计划命中的档位不同，
        所以"我用的模型突然变了"是常态。<b style="color:var(--acc)">/model 是唯一的事实来源</b>——
        别靠记忆判断自己在哪一档，跑一下就知道。另外 <code style="background:var(--code-bg);padding:2px 7px;border-radius:4px;color:var(--acc);font-family:var(--mono);font-size:12px;border:1px solid var(--line)">/effort</code>
        可以在不改模型的前提下调推理强度，2.1.111 之后还能用 xhigh，2.1.284 之后 Ultracode 成为独立开关。
      </p>
    </div>
  </section>

  <!-- TAB 7: OFFICIAL DOCS INDEX -->
  <section id="v-docs" style="display:none">
    <h2 style="font-size:22px;margin:0 0 10px;font-weight:650;font-family:var(--serif)">官方手册与协议规范权威直链</h2>
    <p style="color:var(--tx2);font-size:14px;margin:0 0 24px;line-height:1.6">
      直链 2026-10-18 的 code.claude.com/docs。旧的 docs.anthropic.com/agents-and-tools/claude-code 路径已替换为现行页面。changelog 与手册不一致的地方标了待核。
    </p>
    <div class="doc-grid" id="docgrid"></div>
  </section>

  <!-- TAB 8: QUIZ -->
  <section class="quiz" id="v-quiz" style="display:none">
    <h3>🧠 架构深度测验 · 测视你对 Agent OS 的理解层次</h3>
    <p class="lead">从 v0.2 到 v2.1.303。答完看看你对系统调用模型、注意力隔离与物理失效包线的理解深度。</p>
    
    <div class="quiz-progress-wrap">
      <div class="quiz-progress-bar" id="quiz-progress"></div>
    </div>

    <div id="qlist"></div>
    <div class="sbar">
      <div class="sc-group">
        <span class="sc" id="sc">0</span><small style="color:var(--tx3)">/ 8 已答</small>
        <span class="sc-rate" id="sc-rate"></span>
      </div>
      <button class="rst" id="rst">重新作答</button>
    </div>
  </section>

  <div class="foot">
    数据整理自 Anthropic 官方 changelog 与 <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener">code.claude.com/docs/en/changelog</a>、GitHub anthropics/claude-code<br/>
    整理时间：2026-10-19 · 覆盖 v0.2.21（2025-04）→ v2.1.303（2026-10-18）· 手册地址以 code.claude.com/docs 为准
  </div>
</div>

<script>
` + dataBlock + `
/* =======================================================================
   RENDER LOGIC (Master-Detail, Real-time Search, Simulator & Interaction)
   ======================================================================= */
const $ = s => document.querySelector(s);
let cur = VERSIONS.length - 1; // 默认最新版
let filterEra = 'all';        // 当前筛选的阶段 ('all' 或 'e1'~'e6')
let searchKeyword = '';       // 搜索关键词
let activeCapFilter = 'all';  // 能力地图分类筛选

function eraOf(id){ return ERAS.find(e=>e.id===id) || ERAS[0] }

/* ---------- ERAS & FILTER PILLS ---------- */
function renderEras(){
  $("#eras").innerHTML = ERAS.map(e=>{
    const count = VERSIONS.filter(v=>v.era===e.id).length;
    return \`
    <div class="era \${filterEra===e.id?'active':''}" data-era="\${e.id}" style="--ec:\${e.color}">
      <div class="era-head">
        <span class="ed">\${e.date}</span>
        <span class="era-count">\${count} 个版本</span>
      </div>
      <div class="et">\${e.name}</div>
      <div class="es">\${e.sub}</div>
    </div>\`;
  }).join("");

  document.querySelectorAll('.era').forEach(el=>{
    el.addEventListener('click', ()=>{
      const targetEra = el.dataset.era;
      filterEra = (filterEra === targetEra) ? 'all' : targetEra;
      onFilterChange();
    });
  });
}

function renderFilterPills(){
  const allCount = VERSIONS.length;
  let html = \`<button class="filter-pill \${filterEra==='all'?'active':''}" data-era="all">全部版本 (\${allCount})</button>\`;
  ERAS.forEach(e=>{
    const count = VERSIONS.filter(v=>v.era===e.id).length;
    html += \`<button class="filter-pill \${filterEra===e.id?'active':''}" data-era="\${e.id}">\${e.name} (\${count})</button>\`;
  });
  $("#filter-pills").innerHTML = html;

  document.querySelectorAll('.filter-pill').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      filterEra = btn.dataset.era;
      onFilterChange();
    });
  });
}

function onFilterChange(){
  renderEras();
  renderFilterPills();
  const filtered = getFilteredVersions();
  if (!filtered.some(item => item.i === cur)) {
    if (filtered.length > 0) cur = filtered[0].i;
  }
  renderTl();
  renderDetail(false);
}

function getFilteredVersions(){
  const kw = searchKeyword.trim().toLowerCase();
  return VERSIONS.map((v, i) => ({ v, i }))
    .filter(item => {
      if (filterEra !== 'all' && item.v.era !== filterEra) return false;
      if (!kw) return true;
      const v = item.v;
      const haystack = (v.ver + ' ' + v.title + ' ' + v.desc + ' ' + (v.model||'') + ' ' + v.tags.join(' ') + ' ' + 
        v.features.map(f=>f.t + ' ' + f.b + ' ' + f.w).join(' ')).toLowerCase();
      return haystack.includes(kw);
    })
    .reverse(); // 从最新版本往下排
}

/* ---------- TIMELINE LIST ---------- */
function renderTl(){
  const filtered = getFilteredVersions();
  const eraObj = filterEra === 'all' ? null : eraOf(filterEra);
  
  if (searchKeyword.trim()) {
    $("#nav-count").textContent = \`找到 \${filtered.length} 个匹配版本\`;
  } else if (filterEra === 'all') {
    $("#nav-count").textContent = \`显示全部 \${filtered.length} 个版本\`;
  } else {
    $("#nav-count").textContent = \`显示 \${filtered.length} 个版本（\${eraObj.name}）\`;
  }

  if (filtered.length === 0) {
    $("#tl").innerHTML = \`
      <div style="padding:32px 16px;text-align:center;color:var(--tx3);font-size:13px">
        没有找到匹配 "<b>\${searchKeyword}</b>" 的版本记录<br/>
        <button id="rst-search" style="margin-top:10px;padding:4px 10px;font-size:12px;background:var(--code-bg);border:1px solid var(--line);border-radius:4px;cursor:pointer">清空搜索条件</button>
      </div>\`;
    const rst = $("#rst-search");
    if (rst) rst.onclick = () => {
      searchKeyword = '';
      $("#ver-search").value = '';
      $("#search-clear").style.display = 'none';
      onFilterChange();
    };
    return;
  }

  $("#tl").innerHTML = filtered.map(item => {
    const v = item.v;
    const i = item.i;
    return \`
    <div class="tl-card \${i === cur ? 'active' : ''} \${v.major ? 'major' : ''}" data-i="\${i}" id="tl-card-\${i}">
      <div class="tl-card-top">
        <span class="date-badge">\${v.date}</span>
        <span class="ver-badge">\${v.ver}</span>
        \${v.model ? \`<span class="model-pill">\${v.model}</span>\` : ''}
      </div>
      <div class="tl-card-title">\${v.title}</div>
      <div class="tl-card-desc">\${v.desc}</div>
      <div class="tl-card-tags">
        \${v.tags.map(t => \`<span class="tag">#\${t}</span>\`).join('')}
      </div>
    </div>\`;
  }).join("");

  document.querySelectorAll('.tl-card').forEach(card => {
    card.addEventListener('click', () => {
      cur = +card.dataset.i;
      updateTlActive(false);
      renderDetail(false);
      if (window.innerWidth < 960) {
        showMobileDetail();
      }
    });
  });
}

function updateTlActive(scrollIntoList){
  document.querySelectorAll('.tl-card').forEach(c => {
    const isAct = +c.dataset.i === cur;
    c.classList.toggle('active', isAct);
    if(isAct && scrollIntoList){
      c.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
}

/* ---------- DETAIL VIEW ---------- */
function renderDetail(doScroll){
  const v = VERSIONS[cur], e = eraOf(v.era);
  const prevV = cur > 0 ? VERSIONS[cur - 1] : null;
  const nextV = cur < VERSIONS.length - 1 ? VERSIONS[cur + 1] : null;

  $("#detail").innerHTML = \`
    <div class="dhead">
      <div class="dhead-top">
        <div class="dver">\${v.ver} · \${v.date}</div>
        <div class="dnav">
          <button class="copy-btn" id="copy-summary-btn" title="复制本版本更新要点">📋 复制要点</button>
          <button class="navb" id="p" \${!prevV ? 'disabled' : ''} title="快捷键: [ 或 ↑">← \${prevV ? prevV.ver : '最早版本'}</button>
          <button class="navb" id="n" \${!nextV ? 'disabled' : ''} title="快捷键: ] 或 ↓">\${nextV ? nextV.ver : '最新版本'} →</button>
        </div>
      </div>
      <h2 class="dtitle">\${v.title}</h2>
      <div class="dmeta">
        <span><b>所属阶段</b> \${e.name}</span>
        \${v.model ? \`<span><b>默认/核心模型</b> \${v.model}</span>\` : ''}
      </div>
      <p class="dsum">\${v.desc}</p>
    </div>
    <div class="dbody">
      <div class="sec">
        <div class="sh">核心功能演进与逐版本记录</div>
        \${v.features.map(f=>\`
          <div class="fitem">
            <div class="ficon">\${f.icon}</div>
            <div>
              <div class="fitem-header">
                <h5>\${f.t}</h5>
                \${f.doc ? \`<a class="doc-link" href="\${f.doc}" target="_blank" rel="noopener">📖 官方手册 ↗</a>\` : ''}
              </div>
              <p>\${f.b}</p>
              <div class="fwhy">\${f.w}</div>
            </div>
          </div>\`).join('')}
      </div>
    </div>\`;

  const btnP = $("#p"), btnN = $("#n");
  if (btnP) btnP.onclick = () => { if(cur > 0){ cur--; ensureVersionVisibleInNav(); } };
  if (btnN) btnN.onclick = () => { if(cur < VERSIONS.length - 1){ cur++; ensureVersionVisibleInNav(); } };

  const copyBtn = $("#copy-summary-btn");
  if (copyBtn) {
    copyBtn.onclick = () => {
      const summaryText = \`Claude Code \${v.ver} (\${v.date}) · \${v.title}\\n\\n\${v.desc}\\n\\n【核心特性】\\n\` +
        v.features.map(f => \`• \${f.t}: \${f.b}\`).join('\\n');
      navigator.clipboard.writeText(summaryText).then(() => {
        const orig = copyBtn.textContent;
        copyBtn.textContent = '✓ 已复制!';
        setTimeout(() => { copyBtn.textContent = orig; }, 1800);
      });
    };
  }

  if (doScroll && window.innerWidth < 960) {
    $("#detail").scrollIntoView({ behavior:"smooth", block:"start" });
  }
}

function ensureVersionVisibleInNav(){
  if (filterEra !== 'all' && VERSIONS[cur].era !== filterEra){
    filterEra = 'all';
    renderEras();
    renderFilterPills();
  }
  if (searchKeyword.trim()) {
    searchKeyword = '';
    $("#ver-search").value = '';
    $("#search-clear").style.display = 'none';
  }
  renderTl();
  updateTlActive(true);
  renderDetail(false);
}

/* ---------- SEARCH & KEYBOARD LISTENERS ---------- */
const searchInput = $("#ver-search");
const searchClear = $("#search-clear");

if (searchInput) {
  searchInput.addEventListener('input', e => {
    searchKeyword = e.target.value;
    searchClear.style.display = searchKeyword ? 'block' : 'none';
    const filtered = getFilteredVersions();
    if (filtered.length > 0 && !filtered.some(item => item.i === cur)) {
      cur = filtered[0].i;
    }
    renderTl();
    renderDetail(false);
  });

  searchClear.addEventListener('click', () => {
    searchKeyword = '';
    searchInput.value = '';
    searchClear.style.display = 'none';
    onFilterChange();
    searchInput.focus();
  });
}

document.querySelectorAll('.jump-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.target;
    if (t === 'latest') cur = VERSIONS.length - 1;
    else if (t === 'v2.0') cur = VERSIONS.findIndex(v => v.ver === 'v2.0.0');
    else if (t === 'v1.0') cur = VERSIONS.findIndex(v => v.ver === 'v1.0.0');
    else if (t === 'v0.2') cur = 0;
    ensureVersionVisibleInNav();
  });
});

window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
    if (e.key === 'Escape') {
      e.target.blur();
    }
    return;
  }
  if (e.key === '/') {
    e.preventDefault();
    if (searchInput) {
      searchInput.focus();
      searchInput.select();
    }
    return;
  }
  if (e.key === 'ArrowDown' || e.key === 'j' || e.key === ']') {
    e.preventDefault();
    if (cur < VERSIONS.length - 1) {
      cur++;
      ensureVersionVisibleInNav();
    }
  } else if (e.key === 'ArrowUp' || e.key === 'k' || e.key === '[') {
    e.preventDefault();
    if (cur > 0) {
      cur--;
      ensureVersionVisibleInNav();
    }
  }
});

/* ---------- MOBILE VIEW TOGGLE ---------- */
const mobBtnList = $("#mob-btn-list");
const mobBtnDetail = $("#mob-btn-detail");
const paneList = $("#pane-list");
const paneDetail = $("#pane-detail");

function showMobileList(){
  if (window.innerWidth >= 960) return;
  paneList.style.display = 'block';
  paneDetail.style.display = 'none';
  mobBtnList.classList.add('active');
  mobBtnDetail.classList.remove('active');
}

function showMobileDetail(){
  if (window.innerWidth >= 960) return;
  paneList.style.display = 'none';
  paneDetail.style.display = 'block';
  mobBtnDetail.classList.add('active');
  mobBtnList.classList.remove('active');
  paneDetail.scrollIntoView({ behavior:"smooth" });
}

if (mobBtnList && mobBtnDetail) {
  mobBtnList.onclick = showMobileList;
  mobBtnDetail.onclick = showMobileDetail;
}

window.addEventListener('resize', () => {
  if (window.innerWidth >= 960) {
    paneList.style.display = '';
    paneDetail.style.display = '';
  }
});

/* ---------- TAB 4: INTERACTIVE TOKEN CALCULATOR ---------- */
let simTokens = 200000;
let simHitRate = 0.80;

function calculateSim(){
  const T = simTokens;
  const H = simHitRate;
  const outTokens = 2000;
  
  // Models pricing: [name, inPrice, cacheRead, outPrice]
  const models = [
    { n: "Claude Sonnet 5.5", inP: 2.00, cP: 0.20, outP: 10.00 },
    { n: "Claude Opus 5.5",   inP: 4.00, cP: 0.20, outP: 20.00 },
    { n: "Claude Haiku 4.5",  inP: 0.80, cP: 0.08, outP: 4.00 }
  ];

  $("#sim-results").innerHTML = models.map(m => {
    // Single turn cost with cache
    const singleIn = (T * (1 - H) * m.inP + T * H * m.cP) / 1000000;
    const singleOut = (outTokens * m.outP) / 1000000;
    const singleTotal = singleIn + singleOut;

    // 20 turns cost (1 cold start + 19 cached turns)
    const coldIn = (T * m.inP) / 1000000;
    const sessionIn = coldIn + 19 * singleIn;
    const sessionOut = 20 * singleOut;
    const sessionTotal = sessionIn + sessionOut;

    // Without cache 20 turns
    const noCacheTotal = 20 * (coldIn + singleOut);
    const saved = noCacheTotal - sessionTotal;
    const savedPct = Math.round((saved / noCacheTotal) * 100);

    return \`
      <div class="sim-res-card">
        <div class="sim-res-model">\${m.n}</div>
        <div class="sim-res-price">$\${sessionTotal.toFixed(2)}</div>
        <div class="sim-res-sub">20 轮连续会话成本 (单次 $\${singleTotal.toFixed(3)})</div>
        <div class="sim-res-save">Prompt Cache 节省 \${savedPct}% (省 $\${saved.toFixed(2)})</div>
      </div>\`;
  }).join('');
}

document.querySelectorAll('#sim-chips .sim-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('#sim-chips .sim-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    simTokens = +chip.dataset.tok;
    calculateSim();
  });
});

const simSlider = $("#sim-slider");
if (simSlider) {
  simSlider.addEventListener('input', e => {
    simHitRate = +e.target.value / 100;
    $("#sim-val").textContent = e.target.value + '%';
    calculateSim();
  });
}

/* ---------- TAB 5: CAPABILITIES MATRIX WITH FILTER ---------- */
function renderCaps(){
  const pills = [
    { id: "all", name: "全部能力 (8)" },
    { id: "MEMORY", name: "上下文与记忆" },
    { id: "ORCHESTRATION", name: "Agent 编排与多智能体" },
    { id: "PERMISSIONS", name: "权限与企业管控" },
    { id: "EXTENSIBILITY", name: "扩展生态与 MCP" },
    { id: "SURFACES", name: "运行界面与多端" },
    { id: "COST", name: "成本控制与限额" }
  ];

  $("#caps-pills").innerHTML = pills.map(p => \`
    <button class="caps-pill \${activeCapFilter===p.id?'active':''}" data-cap="\${p.id}">\${p.name}</button>
  \`).join('');

  document.querySelectorAll('.caps-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCapFilter = btn.dataset.cap;
      renderCaps();
    });
  });

  const filtered = CAPS.filter(c => {
    if (activeCapFilter === 'all') return true;
    return c.sub.includes(activeCapFilter);
  });

  $("#capgrid").innerHTML = filtered.map(c=>\`
    <div class="cap">
      <div class="caph">
        <div class="ci">\${c.icon}</div>
        <div><h4>\${c.name}</h4><div class="cs2">\${c.sub}</div></div>
      </div>
      \${c.lines.map(l=>\`
        <div class="capline">
          <div class="when">\${l.w}</div>
          <div class="what"><b>\${l.t.split("·")[0].replace(/<[^>]+>/g,"")}</b>\${l.t.includes("·")?" · "+l.t.split("·").slice(1).join("·"):""}</div>
        </div>\`).join('')}
    </div>\`).join('');
}

/* ---------- TAB 6: MODELS SPECTRUM ---------- */
function renderModels(){
  $("#mtbody").innerHTML = MODELS.map(m=>\`
    <tr>
      <td class="mname">\${m.n}</td>
      <td>\${m.w}</td>
      <td class="mctx">\${m.ctx}</td>
      <td class="mprice">\${m.p}</td>
      <td>\${m.def?'<span class="mdef">曾为默认</span>':''}\${m.note?'<div style="font-size:11.5px;color:var(--tx3);margin-top:4px">'+m.note+'</div>':''}</td>
    </tr>\`).join("");
}

/* ---------- TAB 7: OFFICIAL DOCS WITH COPY ---------- */
function renderDocs(){
  $("#docgrid").innerHTML = OFFICIAL_DOCS.map(d=>\`
    <div class="doc-card">
      <div class="doc-card-head">
        <h4>\${d.title}</h4>
        <span class="tag">\${d.cat}</span>
      </div>
      <p>\${d.desc}</p>
      <div class="cmd-box">
        <code>\${d.cmd}</code>
        <button class="cmd-copy-btn" data-cmd="\${d.cmd.replace(/"/g, '&quot;')}">复制</button>
      </div>
      <div class="doc-card-foot">
        <span>版本：\${d.ver}</span>
        <a class="doc-link" href="\${d.url}" target="_blank" rel="noopener">查阅官方文档 ↗</a>
      </div>
    </div>\`).join('');

  document.querySelectorAll('.cmd-copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.dataset.cmd;
      navigator.clipboard.writeText(cmd).then(() => {
        const orig = btn.textContent;
        btn.textContent = '已复制!';
        setTimeout(() => { btn.textContent = orig; }, 1600);
      });
    });
  });
}

/* ---------- TAB 8: QUIZ WITH PROGRESS BAR ---------- */
function renderQuiz(){
  $("#qlist").innerHTML = QUIZ.map((q,i)=>\`
    <div class="qc" data-q="\${i}">
      <div class="qn">SYSTEM QUESTION \${String(i+1).padStart(2,"0")}</div>
      <div class="qt">\${q.q}</div>
      <div class="opts">
        \${q.o.map((o,j)=>\`
          <div class="opt" data-q="\${i}" data-j="\${j}">
            <div class="ltr">\${String.fromCharCode(65+j)}</div><div>\${o.t}</div>
          </div>\`).join('')}
      </div>
      <div class="expl"><b>权威解析：</b>\${q.o.find(x=>x.ok).e}</div>
    </div>\`).join("");
  
  $("#sc").textContent = "0";
  $("#sc-rate").textContent = "";
  $("#quiz-progress").style.width = "0%";
  
  let answered = 0;
  let correct = 0;

  document.querySelectorAll('#qlist .opt').forEach(el=>{
    el.addEventListener('click', ()=>{
      if(el.classList.contains('done')) return;
      const qi=+el.dataset.q, ji=+el.dataset.j;
      const card = document.querySelector(\`.qc[data-q="\${qi}"]\`);
      card.querySelectorAll('.opt').forEach(x=>x.classList.add('done'));
      
      const isCorrect = QUIZ[qi].o[ji].ok;
      if(isCorrect) {
        el.classList.add('right');
        correct++;
      } else {
        el.classList.add('wrong');
        card.querySelector(\`.opt[data-j="\${QUIZ[qi].o.findIndex(x=>x.ok)}"]\`).classList.add('right');
      }
      card.querySelector('.expl').classList.add('show');
      
      answered++;
      $("#sc").textContent = answered;
      const pct = Math.round((answered / QUIZ.length) * 100);
      $("#quiz-progress").style.width = pct + "%";
      $("#sc-rate").textContent = \`（正确率 \${Math.round((correct / answered) * 100)}%）\`;
    });
  });
}

$("#rst").onclick = () => { renderQuiz(); };

/* ---------- TABS SWITCHING ---------- */
document.querySelectorAll('.tab').forEach(t=>{
  t.addEventListener('click', ()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
    t.classList.add('active');
    const m = t.dataset.m;
    ["journey","arch","bound","econ","caps","models","docs","quiz"].forEach(k=>{
      const el = $("#v-"+k);
      if(el) el.style.display = (k===m) ? "" : "none";
    });
    if(m==="econ") calculateSim();
    if(m==="caps") renderCaps();
    if(m==="models") renderModels();
    if(m==="docs") renderDocs();
    if(m==="quiz") renderQuiz();
    
    // Smooth scroll back to sticky tabs bar
    const tabsBar = document.querySelector(".tabs-sticky");
    if (tabsBar) {
      window.scrollTo({ top: tabsBar.offsetTop - 10, behavior: "smooth" });
    }
  });
});

/* ---------- INITIALIZATION ---------- */
renderEras();
renderFilterPills();
renderTl();
renderDetail(false);
calculateSim();
</script>
</body>
</html>
`;

fs.writeFileSync(targetFile, newHtml);
console.log('Successfully wrote updated claude-code-history.html! Length:', newHtml.length);
