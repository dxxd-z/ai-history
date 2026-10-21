#!/usr/bin/env node
/**
 * publish-site.js — 把可浏览文件复制到 dist/，供 Cloudflare Pages / Workers 发布。
 *
 * 只复制白名单。构建脚本、历史 JSON 和协作文档留在仓库里，不进入发布目录。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const ROOT_FILES = [
  'index.html',
  '404.html',
  'ai-history.html',
  'history.html',
  'claude-code-history.html',
];

const HEADERS = `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/events/*.md
  Content-Type: text/plain; charset=utf-8
`;

function copyFile(rel) {
  const src = path.join(ROOT, rel);
  const dest = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

for (const rel of ROOT_FILES) copyFile(rel);

for (const dir of ['year', 'companies', 'products', 'models', 'research', 'nv', 'people', 'evals', 'papers', 'study', 'practice']) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) throw new Error('缺少生成目录 ' + dir + '，请先运行 node scripts/build-archive.js');
  for (const name of fs.readdirSync(abs)) {
    if (!name.endsWith('.html')) continue;
    copyFile(path.join(dir, name));
  }
}

const eventsDir = path.join(ROOT, 'events');
for (const name of fs.readdirSync(eventsDir)) {
  if (name.startsWith('.')) continue;
  if (!name.endsWith('.html') && !name.endsWith('.md')) continue;
  copyFile(path.join('events', name));
}

const logosDir = path.join(ROOT, 'assets', 'logos');
if (!fs.existsSync(logosDir)) throw new Error('缺少 assets/logos，请先运行 node scripts/build-archive.js');
for (const name of fs.readdirSync(logosDir)) {
  if (!name.endsWith('.svg')) continue;
  copyFile(path.join('assets', 'logos', name));
}

fs.writeFileSync(path.join(DIST, '_headers'), HEADERS);

const required = [
  'index.html',
  '404.html',
  'ai-history.html',
  'history.html',
  'year/index.html',
  'year/2026.html',
  'companies/index.html',
  'companies/openai.html',
  'companies/anthropic.html',
  'companies/google.html',
  'companies/deepseek.html',
  'companies/meta.html',
  'companies/xai.html',
  'companies/zhipu.html',
  'companies/nvidia.html',
  'companies/huawei.html',
  'nv/index.html',
  'products/index.html',
  'products/chatgpt.html',
  'products/claude.html',
  'products/gemini.html',
  'products/deepseek.html',
  'products/llama.html',
  'products/claude-code.html',
  'products/cursor.html',
  'products/copilot.html',
  'products/grok.html',
  'products/glm.html',
  'products/manus.html',
  'products/qwen.html',
  'products/kimi.html',
  'models/index.html',
  'research/index.html',
  'research/world-models.html',
  'research/asi-labs.html',
  'research/embodied-ai.html',
  'research/ai-for-science.html',
  'research/neuromorphic.html',
  'research/autonomous-labs.html',
  'people/index.html',
  'evals/index.html',
  'papers/index.html',
  'study/index.html',
  'practice/index.html',
  'events/ai-2026.html',
  'events/2026-01.md',
  'assets/logos/anthropic.svg',
  'assets/logos/deepseek.svg',
  'assets/logos/google.svg',
  'assets/logos/meta.svg',
  'assets/logos/openai.svg',
  'assets/logos/xai.svg',
  'assets/logos/zhipu.svg',
  '_headers',
];
for (const rel of required) {
  if (!fs.existsSync(path.join(DIST, rel))) {
    throw new Error('发布目录缺少 ' + rel);
  }
}

const homeLink = fs.readFileSync(path.join(DIST, 'ai-history.html'), 'utf8');
if (!homeLink.includes('href="index.html"')) {
  throw new Error('ai-history.html 缺少返回档案首页的链接');
}

console.log('已发布到 dist/');
