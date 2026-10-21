#!/usr/bin/env node
/**
 * 构建前检查。
 *
 * - history/era-*.json 的事件要有稳定 id。没有外部链接的旧条目必须标明 sourceOptional。
 * - 新事件、公司决策、产品版本、研究里程碑、年内重点、人物条目都要有 source 或 eventId。
 * - eventId 必须指向一条已经存在的全景事件。
 * - inbox/*.json 可以是草稿，但 status 为 confirmed 时必须有 source。发布脚本不复制 inbox。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIMS = ['基础理论', '算力', '架构', '训练方法', '推理能力', '多模态', 'Agent', '产业与资本', '治理监管'];
const CLAIM_KEYS = ['decisions', 'versions', 'milestones', 'keyEvents', 'people', 'institutions'];
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readJson(rel) {
  return JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
}

function loadEvents() {
  const events = [];
  for (let n = 1; n <= 5; n++) {
    const data = readJson(`history/era-${n}.json`);
    data.events.forEach((event, index) => events.push({ event, era: n, index, file: `history/era-${n}.json` }));
  }
  return events;
}

function validateHistory(errors) {
  const seen = new Map();
  for (const { event, index, file } of loadEvents()) {
    const where = `${file} events[${index}]`;
    if (!event.id || !ID_RE.test(event.id)) errors.push(`${where} 缺少合法 id`);
    else if (seen.has(event.id)) errors.push(`${where} 的 id 与 ${seen.get(event.id)} 重复：${event.id}`);
    else seen.set(event.id, where);
    for (const key of ['date', 'title', 'cat', 'type', 'what', 'why']) {
      if (!event[key]) errors.push(`${where} 缺少 ${key}`);
    }
    if (event.cat && !DIMS.includes(event.cat)) errors.push(`${where} 的维度不在九类之中：${event.cat}`);
    if (event.type && !['breakthrough', 'milestone'].includes(event.type)) errors.push(`${where} 的 type 无法识别`);
    if (!event.source && !event.sourceOptional) errors.push(`${where} 既没有 source，也没有 sourceOptional`);
    if (event.sourceOptional && event.source) errors.push(`${where} 已有 source，不必再标 sourceOptional`);
    if (event.eventId) errors.push(`${where} 全景事件本身不能再引用 eventId`);
  }
  return seen;
}

function walkArchiveFiles() {
  const files = [];
  function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) walk(abs);
      else if (name.endsWith('.json')) files.push(abs);
    }
  }
  walk(path.join(ROOT, 'archive'));
  return files;
}

function validateClaims(errors, ids) {
  for (const abs of walkArchiveFiles()) {
    const rel = path.relative(ROOT, abs);
    const data = JSON.parse(fs.readFileSync(abs, 'utf8'));
    const lists = CLAIM_KEYS.flatMap(key => (data[key] || []).map((item, index) => ({ item, where: `${rel} ${key}[${index}]` })));
    if (data.sinceLog && Array.isArray(data.sinceLog.items)) {
      data.sinceLog.items.forEach((item, index) => lists.push({ item, where: `${rel} sinceLog.items[${index}]` }));
    }
    for (const listName of ['achievements', 'views', 'directions']) {
      (data[listName] || []).forEach((item, index) => {
        if (item && typeof item === 'object' && 'text' in item) lists.push({ item, where: `${rel} ${listName}[${index}]` });
      });
    }
    for (const { item, where } of lists) {
      if (item.eventId && !ID_RE.test(item.eventId)) errors.push(`${where} 的 eventId 不合法`);
      const message = claimError(item, ids);
      if (message) errors.push(`${where} ${message}`);
    }
  }
}

function validateCoverage(errors) {
  const coverage = readJson('archive/coverage.json');
  if (!Array.isArray(coverage.deferred) || !coverage.deferred.length) errors.push('archive/coverage.json 缺少 deferred');
  for (const item of coverage.deferred || []) {
    if (!item.id || !item.title || !item.reason) errors.push('coverage.deferred 有条目缺少 id、title 或 reason');
  }
}

function inboxError(name, item) {
  if (item.status === 'confirmed' && !item.source) return `inbox/${name} 已确认但没有 source，不能进入发布`;
  return '';
}

function validateInbox(errors) {
  const dir = path.join(ROOT, 'inbox');
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const item = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    const message = inboxError(name, item);
    if (message) errors.push(message);
  }
}

function validatePublishWhitelist(errors) {
  const text = fs.readFileSync(path.join(__dirname, 'publish-site.js'), 'utf8');
  if (text.includes('inbox/')) errors.push('publish-site.js 不应复制 inbox');
}

function validateUrl(value) {
  return typeof value === 'string' && /^https?:\/\//.test(value);
}

function validateNv(errors, ids) {
  const rel = 'archive/nv.json';
  const data = readJson(rel);
  if (data.id !== 'nv') errors.push(`${rel} 的 id 必须是 nv`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.asOf || '')) errors.push(`${rel} 缺少 asOf`);
  for (const key of ['kicker', 'name', 'title', 'summary', 'scope', 'watch']) {
    if (!data[key] || typeof data[key] !== 'string') errors.push(`${rel} 缺少 ${key}`);
  }
  const seen = new Set();
  function takeId(id, where) {
    if (!id || !ID_RE.test(id)) errors.push(`${where} 缺少合法 id`);
    else if (seen.has(id)) errors.push(`${where} 的 id 与已有条目重复：${id}`);
    else seen.add(id);
  }
  if (!Array.isArray(data.layers) || data.layers.length < 4) errors.push(`${rel} 缺少 layers`);
  (data.layers || []).forEach((item, index) => {
    const where = `${rel} layers[${index}]`;
    takeId(item.id, where);
    if (!item.title || !item.body) errors.push(`${where} 缺少 title 或 body`);
  });
  if (!Array.isArray(data.families) || !data.families.length) errors.push(`${rel} 缺少 families`);
  (data.families || []).forEach((family, index) => {
    const where = `${rel} families[${index}]`;
    takeId(family.id, where);
    for (const key of ['sec', 'name', 'summary']) {
      if (!family[key]) errors.push(`${where} 缺少 ${key}`);
    }
    if (!Array.isArray(family.items) || !family.items.length) errors.push(`${where} 没有条目`);
    (family.items || []).forEach((item, itemIndex) => {
      const itemWhere = `${where} items[${itemIndex}]`;
      takeId(item.id, itemWhere);
      for (const key of ['name', 'role', 'what', 'source']) {
        if (!item[key]) errors.push(`${itemWhere} 缺少 ${key}`);
      }
      if (item.source && !validateUrl(item.source)) errors.push(`${itemWhere} 的 source 需要是 URL`);
      if (item.also && !validateUrl(item.also)) errors.push(`${itemWhere} 的 also 需要是 URL`);
      if (item.pending != null && typeof item.pending !== 'boolean') errors.push(`${itemWhere} 的 pending 必须是布尔值`);
    });
  });
  function validateDated(list, name, minimum) {
    if (!Array.isArray(list) || list.length < minimum) errors.push(`${rel} 缺少 ${name}`);
    (list || []).forEach((item, index) => {
      const where = `${rel} ${name}[${index}]`;
      if (!item.date || !/^\d{4}(-\d{2}-\d{2})?$/.test(item.date)) errors.push(`${where} 的 date 无法识别`);
      for (const key of ['title', 'what', 'why']) {
        if (!item[key]) errors.push(`${where} 缺少 ${key}`);
      }
      if (!item.source && !item.eventId) errors.push(`${where} 缺少 source 或 eventId`);
      if (item.source && !validateUrl(item.source)) errors.push(`${where} 的 source 需要是 URL`);
      if (item.also && !validateUrl(item.also)) errors.push(`${where} 的 also 需要是 URL`);
      if (item.eventId && !ids.has(item.eventId)) errors.push(`${where} 找不到全景事件：${item.eventId}`);
      if (item.pending != null && typeof item.pending !== 'boolean') errors.push(`${where} 的 pending 必须是布尔值`);
      if (item.dispute != null && !String(item.dispute).trim()) errors.push(`${where} 的 dispute 是空的`);
    });
  }
  validateDated(data.history, 'history', 3);
  validateDated(data.gtc, 'gtc', 8);
  validateDated(data.roadmap, 'roadmap', 3);
  validateGpuRoadmap(errors, rel, data.gpuRoadmap, takeId);
  if (!Array.isArray(data.open) || !data.open.length) errors.push(`${rel} 缺少 open`);
  (data.open || []).forEach((item, index) => {
    const where = `${rel} open[${index}]`;
    takeId(item.id, where);
    if (!item.title || !item.reason || !item.source) errors.push(`${where} 缺少 title、reason 或 source`);
    if (item.source && !validateUrl(item.source)) errors.push(`${where} 的 source 需要是 URL`);
    if (item.also && !validateUrl(item.also)) errors.push(`${where} 的 also 需要是 URL`);
  });
}

function validateGpuRoadmap(errors, rel, spec, takeId) {
  const where = `${rel} gpuRoadmap`;
  if (!spec || typeof spec !== 'object') {
    errors.push(`${where} 缺少`);
    return;
  }
  takeId('gpu-roadmap', where);
  for (const key of ['title', 'note', 'scaleNote']) {
    if (!spec[key] || typeof spec[key] !== 'string') errors.push(`${where} 缺少 ${key}`);
  }
  if (typeof spec.scaleWatts !== 'number' || spec.scaleWatts <= 0) errors.push(`${where} 的 scaleWatts 需要是正数`);
  if (!Array.isArray(spec.bands) || spec.bands.length < 3) errors.push(`${where} 至少要有三档`);
  const bandIds = new Set();
  (spec.bands || []).forEach((band, index) => {
    const bandWhere = `${where} bands[${index}]`;
    if (!band.id || !ID_RE.test(band.id)) errors.push(`${bandWhere} 缺少合法 id`);
    else if (bandIds.has(band.id)) errors.push(`${bandWhere} 的 id 重复：${band.id}`);
    else bandIds.add(band.id);
    if (!band.label || !band.note) errors.push(`${bandWhere} 缺少 label 或 note`);
  });
  if (!Array.isArray(spec.rows) || spec.rows.length < 4) errors.push(`${where} 缺少 rows`);
  (spec.rows || []).forEach((row, index) => {
    const rowWhere = `${where} rows[${index}]`;
    takeId(row.id, rowWhere);
    if (!bandIds.has(row.band)) errors.push(`${rowWhere} 的 band 不在档位里`);
    for (const key of ['name', 'form', 'status', 'memory', 'compute', 'power']) {
      if (!row[key] || typeof row[key] !== 'string') errors.push(`${rowWhere} 缺少 ${key}`);
    }
    if (row.memory && !/(GB|未写)/.test(row.memory)) errors.push(`${rowWhere} 的显存缺少单位`);
    if (row.compute && !/(PFLOPS|TFLOPS|未写)/.test(row.compute)) errors.push(`${rowWhere} 的算力缺少单位`);
    if (row.compute && /PFLOPS|TFLOPS/.test(row.compute) && !/(稠密|稀疏|Transformer)/.test(row.compute)) {
      errors.push(`${rowWhere} 的算力没有标精度`);
    }
    if (row.power && !/(W|未写)/.test(row.power)) errors.push(`${rowWhere} 的功耗缺少单位`);
    if (row.power && row.power.includes('未写') && row.powerMarks) errors.push(`${rowWhere} 未写功耗时不能画刻度`);
    if (row.now != null && typeof row.now !== 'boolean') errors.push(`${rowWhere} 的 now 必须是布尔值`);
    if (row.pending != null && typeof row.pending !== 'boolean') errors.push(`${rowWhere} 的 pending 必须是布尔值`);
    if (!Array.isArray(row.sources) || row.sources.length < 1 || row.sources.length > 4) {
      errors.push(`${rowWhere} 的 sources 需要 1 到 4 个 URL`);
    }
    (row.sources || []).forEach((source, sourceIndex) => {
      if (!validateUrl(source)) errors.push(`${rowWhere} sources[${sourceIndex}] 需要是 URL`);
    });
    (row.powerMarks || []).forEach((mark, markIndex) => {
      const markWhere = `${rowWhere} powerMarks[${markIndex}]`;
      if (typeof mark.watts !== 'number' || mark.watts <= 0 || mark.watts > spec.scaleWatts) {
        errors.push(`${markWhere} 的 watts 超出刻度`);
      }
      if (!mark.label || !/W/.test(mark.label)) errors.push(`${markWhere} 的 label 需要带 W`);
    });
  });
  const nowRows = (spec.rows || []).filter(row => row.now);
  if (nowRows.length !== 1) errors.push(`${where} 只能有一行标记为当前正在发货`);
}

function validateCompanyLinks(errors) {
  const dir = path.join(ROOT, 'archive', 'companies');
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    const data = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
    (data.links || []).forEach((link, index) => {
      const where = `archive/companies/${name} links[${index}]`;
      if (!link.href || !link.label || !link.note) errors.push(`${where} 缺少 href、label 或 note`);
      if (link.href && !/^[a-z0-9-]+\/[a-z0-9-]+\.html$/.test(link.href)) errors.push(`${where} 的 href 无法识别`);
      if (link.href === 'nv/index.html' && !fs.existsSync(path.join(ROOT, 'archive', 'nv.json'))) {
        errors.push(`${where} 没有 archive/nv.json`);
      }
    });
  }
}

function validateAll() {
  const errors = [];
  const ids = validateHistory(errors);
  validateClaims(errors, ids);
  validateNv(errors, ids);
  validateCompanyLinks(errors);
  validateCoverage(errors);
  validateInbox(errors);
  validatePublishWhitelist(errors);
  validateEvals(errors, ids);
  validatePapers(errors, ids);
  validateStudy(errors);
  validatePractice(errors);
  validateModels(errors);
  return errors;
}

function validateModels(errors) {
  const data = readJson('archive/models.json');
  const evalIds = new Set();
  const evals = readJson('archive/evals.json');
  for (const group of evals.groups || []) {
    for (const item of group.items || []) if (item.id) evalIds.add(item.id);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.asOf || '')) errors.push('archive/models.json 缺少 asOf');
  const sceneIds = new Set();
  (data.scenes || []).forEach((scene, index) => {
    if (!scene.id || !scene.label) errors.push(`archive/models.json scenes[${index}] 缺少 id 或 label`);
    if (scene.id) sceneIds.add(scene.id);
  });
  const access = new Set(['closed', 'open-weights', 'unstated']);
  const kinds = new Set(['io', 'cache', 'cny', 'approx', 'partial', 'unlisted']);
  const seen = new Set();
  if (!Array.isArray(data.models) || !data.models.length) errors.push('archive/models.json 没有模型');
  (data.models || []).forEach((item, index) => {
    const where = `archive/models.json models[${index}]`;
    if (!item.id || !ID_RE.test(item.id)) errors.push(`${where} 缺少合法 id`);
    else if (seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
    else seen.add(item.id);
    for (const key of ['name', 'company', 'released', 'access', 'scene', 'bestFor', 'source']) {
      if (!item[key]) errors.push(`${where} 缺少 ${key}`);
    }
    if (item.released && !/^\d{4}-\d{2}-\d{2}$/.test(item.released)) errors.push(`${where} 的 released 不是日期`);
    if (item.access && !access.has(item.access)) errors.push(`${where} 的 access 无法识别`);
    if (item.license && item.access !== 'open-weights') errors.push(`${where} 只有开放权重才写 license`);
    if (item.scene && !sceneIds.has(item.scene)) errors.push(`${where} 的 scene 不在场景列表里`);
    if (item.pending != null && typeof item.pending !== 'boolean') errors.push(`${where} 的 pending 必须是布尔值`);
    for (const key of ['companyHref', 'productHref']) {
      if (!item[key]) continue;
      if (!/^(companies|products)\/[a-z0-9-]+\.html$/.test(item[key])) errors.push(`${where} 的 ${key} 无法识别`);
      else {
        const jsonRel = item[key].replace(/\.html$/, '.json');
        if (!fs.existsSync(path.join(ROOT, 'archive', jsonRel))) errors.push(`${where} 的 ${key} 没有对应档案`);
      }
    }
    if (item.source && !/^https?:\/\//.test(item.source) && !fs.existsSync(path.join(ROOT, item.source))) {
      errors.push(`${where} 的 source 找不到：${item.source}`);
    }
    const price = item.price;
    if (!price || !price.kind || !price.display) errors.push(`${where} 缺少 price.kind 或 price.display`);
    else if (!kinds.has(price.kind)) errors.push(`${where} 的 price.kind 无法识别`);
    else if (price.kind === 'io') {
      if (price.currency !== 'USD' || !Number.isFinite(price.input) || !Number.isFinite(price.output) || price.input <= 0 || price.output <= 0) {
        errors.push(`${where} 的标准价需要正数的美元输入和输出`);
      }
    } else if (!price.note) errors.push(`${where} 的非标准价需要 price.note`);
    const rowLabels = (price && price.rows || []).map(row => row && row.label).join(',');
    if (!price || rowLabels !== '输入,缓存,输出' || price.rows.some(row => !row.text)) {
      errors.push(`${where} 的价格需要输入、缓存、输出三行`);
    }
    if (price && price.cache != null && (!Number.isFinite(price.cache) || price.cache < 0)) {
      errors.push(`${where} 的 cache 必须是非负数字`);
    }
    if (price && price.bands != null) {
      if (!Array.isArray(price.bands) || price.bands.length < 2) errors.push(`${where} 的 price.bands 至少要有两档`);
      (price.bands || []).forEach((band, bandIndex) => {
        for (const key of ['label', 'input', 'cache', 'output']) {
          if (!band || !band[key]) errors.push(`${where} price.bands[${bandIndex}] 缺少 ${key}`);
        }
      });
    }
    const context = item.context;
    if (!context || !context.label) errors.push(`${where} 缺少 context.label`);
    else if (context.label === '未记') {
      if (context.tokens != null) errors.push(`${where} 未记的上下文不能再写 tokens`);
    } else if (!Number.isInteger(context.tokens) || context.tokens <= 0) {
      errors.push(`${where} 的 context.tokens 必须是正整数`);
    }
    if (context && context.output != null && (!Number.isInteger(context.output) || context.output <= 0)) {
      errors.push(`${where} 的 context.output 必须是正整数`);
    }
    if (context && context.output != null && !context.outputLabel) errors.push(`${where} 写了 context.output 就要写 outputLabel`);
    if (context && context.note != null && !String(context.note).trim()) errors.push(`${where} 的 context.note 是空的`);
    if (!Array.isArray(item.links) || !item.links.length) errors.push(`${where} 缺少评测或定价链接`);
    (item.links || []).forEach((link, linkIndex) => {
      if (!link.label || !link.href) errors.push(`${where} links[${linkIndex}] 缺少 label 或 href`);
      else if (/^https?:\/\//.test(link.href)) return;
      else if (!/^evals\/index\.html#[a-z0-9-]+$/.test(link.href)) errors.push(`${where} 的链接无法识别：${link.href}`);
      else if (!evalIds.has(link.href.slice('evals/index.html#'.length))) errors.push(`${where} 的评测锚点不存在：${link.href}`);
    });
  });
  (data.reading || []).forEach((item, index) => {
    if (!item.id || !item.title || !item.plain) errors.push(`archive/models.json reading[${index}] 缺少 id、title 或 plain`);
  });
  if (!Array.isArray(data.deferred) || !data.deferred.length) errors.push('archive/models.json 缺少 deferred');
  const deferredIds = new Set();
  for (const item of data.deferred || []) {
    if (!item.id || !item.title || !item.reason) errors.push('models deferred 有条目缺少 id、title 或 reason');
    if (item.id && seen.has(item.id)) errors.push(`models deferred id 与型号重复：${item.id}`);
    if (item.id && deferredIds.has(item.id)) errors.push(`models deferred id 重复：${item.id}`);
    if (item.id) deferredIds.add(item.id);
  }
}

function studyHrefOk(href) {
  return /^https?:\/\//.test(href) || href.startsWith('../') || href.startsWith('#');
}

function validateStudy(errors) {
  const data = readJson('archive/study.json');
  const seen = new Set();
  const levels = new Set(['intro', 'mid', 'advanced']);
  const kinds = new Set(['课程', '书', '教程', '网站', '代码库', '视频', '手册', '账号']);
  const langs = new Set(['中文', '英文', '双语']);
  (data.principles || []).forEach((item, index) => {
    const where = `archive/study.json principles[${index}]`;
    if (!item.id || !item.title || !item.plain) errors.push(`${where} 缺少 id、title 或 plain`);
    if (item.id && seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
    if (item.id) seen.add(item.id);
    (item.links || []).forEach((link, linkIndex) => {
      if (!link.label || !link.href) errors.push(`${where} links[${linkIndex}] 缺少 label 或 href`);
      else if (!studyHrefOk(link.href)) errors.push(`${where} links[${linkIndex}] 的 href 无法识别`);
    });
  });
  const levelIds = new Set();
  (data.levels || []).forEach((level, index) => {
    const where = `archive/study.json levels[${index}]`;
    if (!level.id || !levels.has(level.id) || !level.label || !level.plain) errors.push(`${where} 缺少合法 id、label 或 plain`);
    if (!Array.isArray(level.needs) || level.needs.length < 2) errors.push(`${where} 缺少 needs`);
    (level.needs || []).forEach((line, lineIndex) => {
      if (typeof line !== 'string' || !line.trim()) errors.push(`${where} needs[${lineIndex}] 为空`);
    });
    if (level.id) levelIds.add(level.id);
  });
  if (levelIds.size !== 3) errors.push('archive/study.json 需要入门、中级、高级三级');
  const resourceIds = new Set();
  (data.groups || []).forEach((group, groupIndex) => {
    if (!group.id || !group.title || !group.sec || !group.question) errors.push(`archive/study.json groups[${groupIndex}] 缺少 id、title、sec 或 question`);
    (group.items || []).forEach((item, index) => {
      const where = `archive/study.json groups[${groupIndex}].items[${index}]`;
      if (!item.id || !ID_RE.test(item.id)) errors.push(`${where} 缺少合法 id`);
      else if (seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
      else {
        seen.add(item.id);
        resourceIds.add(item.id);
      }
      for (const key of ['title', 'kind', 'level', 'who', 'why', 'use', 'limit', 'source']) {
        if (!item[key]) errors.push(`${where} 缺少 ${key}`);
      }
      if (item.kind && !kinds.has(item.kind)) errors.push(`${where} 的 kind 无法识别`);
      if (item.level && !levels.has(item.level)) errors.push(`${where} 的 level 无法识别`);
      if (item.lang && !langs.has(item.lang)) errors.push(`${where} 的 lang 无法识别`);
      if (item.source && !/^https?:\/\//.test(item.source)) errors.push(`${where} 的 source 需要是 URL`);
      (item.links || []).forEach((link, linkIndex) => {
        if (!link.label || !link.href) errors.push(`${where} links[${linkIndex}] 缺少 label 或 href`);
        else if (!studyHrefOk(link.href)) errors.push(`${where} links[${linkIndex}] 的 href 无法识别`);
      });
    });
  });
  if (!resourceIds.size) errors.push('archive/study.json 没有材料');
  if (![...resourceIds].includes('python-tutorial') || ![...resourceIds].includes('missing-semester')) {
    errors.push('archive/study.json 缺少前置知识条目');
  }
  (data.paths || []).forEach((item, index) => {
    const where = `archive/study.json paths[${index}]`;
    if (!item.id || !item.title || !item.plain || !item.level) errors.push(`${where} 缺少 id、title、plain 或 level`);
    if (item.level && !levels.has(item.level)) errors.push(`${where} 的 level 无法识别`);
    if (!Array.isArray(item.reads) || !item.reads.length) errors.push(`${where} 缺少 reads`);
    (item.reads || []).forEach(id => {
      if (!resourceIds.has(id)) errors.push(`${where} 找不到材料：${id}`);
    });
  });
  if (!Array.isArray(data.deferred) || !data.deferred.length) errors.push('archive/study.json 缺少 deferred');
  for (const item of data.deferred || []) {
    if (!item.id || !item.title || !item.reason) errors.push('study deferred 有条目缺少 id、title 或 reason');
  }
}

function validatePractice(errors) {
  const data = readJson('archive/practice.json');
  const seen = new Set();
  const requiredGroups = ['general', 'research', 'book', 'canvas', 'notebooklm'];
  (data.principles || []).forEach((item, index) => {
    const where = `archive/practice.json principles[${index}]`;
    if (!item.id || !ID_RE.test(item.id) || !item.title || !item.plain) errors.push(`${where} 缺少合法 id、title 或 plain`);
    if (item.id && seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
    if (item.id) seen.add(item.id);
    (item.links || []).forEach((link, linkIndex) => {
      if (!link.label || !link.href) errors.push(`${where} links[${linkIndex}] 缺少 label 或 href`);
      else if (!/^https?:\/\//.test(link.href)) errors.push(`${where} links[${linkIndex}] 的 href 需要是 URL`);
    });
  });
  const groupIds = new Set();
  (data.groups || []).forEach((group, groupIndex) => {
    const where = `archive/practice.json groups[${groupIndex}]`;
    if (!group.id || !ID_RE.test(group.id) || !group.title || !group.short || !group.sec || !group.question) errors.push(`${where} 缺少合法 id、title、short、sec 或 question`);
    if (group.id && groupIds.has(group.id)) errors.push(`${where} id 重复：${group.id}`);
    if (group.id) groupIds.add(group.id);
    (group.items || []).forEach((item, index) => {
      const itemWhere = `${where}.items[${index}]`;
      if (!item.id || !ID_RE.test(item.id)) errors.push(`${itemWhere} 缺少合法 id`);
      else if (seen.has(item.id)) errors.push(`${itemWhere} id 重复：${item.id}`);
      else seen.add(item.id);
      for (const key of ['title', 'when', 'why', 'prompt']) {
        if (!item[key] || !String(item[key]).trim()) errors.push(`${itemWhere} 缺少 ${key}`);
      }
      if (item.prompt && !item.prompt.includes('{{')) errors.push(`${itemWhere} 的提示词没有可替换的占位符`);
      if (!Array.isArray(item.tags) || !item.tags.length) errors.push(`${itemWhere} 缺少 tags`);
      (item.tags || []).forEach((tag, tagIndex) => {
        if (typeof tag !== 'string' || !tag.trim()) errors.push(`${itemWhere} tags[${tagIndex}] 为空`);
      });
      if (!Array.isArray(item.sources) || !item.sources.length) errors.push(`${itemWhere} 缺少 sources`);
      (item.sources || []).forEach((source, sourceIndex) => {
        if (!source.label || !source.href) errors.push(`${itemWhere} sources[${sourceIndex}] 缺少 label 或 href`);
        else if (!/^https?:\/\//.test(source.href)) errors.push(`${itemWhere} sources[${sourceIndex}] 的 href 需要是 URL`);
      });
    });
  });
  requiredGroups.forEach(id => {
    if (!groupIds.has(id)) errors.push(`archive/practice.json 缺少场景 ${id}`);
  });
}

function validatePapers(errors, ids) {
  const data = readJson('archive/papers.json');
  const seen = new Set();
  const kinds = new Set(['论文', '技术报告', '长文', '发布说明']);
  (data.how || []).forEach((item, index) => {
    if (!item.id || !item.title || !item.plain) errors.push(`archive/papers.json how[${index}] 缺少 id、title 或 plain`);
    if (item.id && seen.has(item.id)) errors.push(`archive/papers.json how[${index}] id 重复：${item.id}`);
    if (item.id) seen.add(item.id);
  });
  const paperIds = new Set();
  (data.groups || []).forEach((group, groupIndex) => {
    if (!group.id || !group.title || !group.sec || !group.question) errors.push(`archive/papers.json groups[${groupIndex}] 缺少 id、title、sec 或 question`);
    (group.items || []).forEach((item, index) => {
      const where = `archive/papers.json groups[${groupIndex}].items[${index}]`;
      if (!item.id || !ID_RE.test(item.id)) errors.push(`${where} 缺少合法 id`);
      else if (seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
      else {
        seen.add(item.id);
        paperIds.add(item.id);
      }
      for (const key of ['year', 'title', 'kind', 'authors', 'mechanism', 'read', 'limit', 'source']) {
        if (!item[key]) errors.push(`${where} 缺少 ${key}`);
      }
      if (item.kind && !kinds.has(item.kind)) errors.push(`${where} 的 kind 无法识别`);
      if (item.source && !/^https?:\/\//.test(item.source)) errors.push(`${where} 的 source 需要是 URL`);
      if (item.eventId && !ids.has(item.eventId)) errors.push(`${where} 找不到全景事件：${item.eventId}`);
      (item.links || []).forEach((link, linkIndex) => {
        if (!link.label || !link.href) errors.push(`${where} links[${linkIndex}] 缺少 label 或 href`);
        else if (!/^https?:\/\//.test(link.href) && !link.href.startsWith('../')) errors.push(`${where} links[${linkIndex}] 的 href 无法识别`);
      });
    });
  });
  if (!paperIds.size) errors.push('archive/papers.json 没有论文');
  (data.judgments || []).forEach((item, index) => {
    const where = `archive/papers.json judgments[${index}]`;
    if (!item.id || !item.title || !item.plain) errors.push(`${where} 缺少 id、title 或 plain`);
    if (!Array.isArray(item.reads) || !item.reads.length) errors.push(`${where} 缺少 reads`);
    (item.reads || []).forEach(id => {
      if (!paperIds.has(id)) errors.push(`${where} 找不到论文：${id}`);
    });
  });
  if (!Array.isArray(data.deferred) || !data.deferred.length) errors.push('archive/papers.json 缺少 deferred');
  for (const item of data.deferred || []) {
    if (!item.id || !item.title || !item.reason) errors.push('papers deferred 有条目缺少 id、title 或 reason');
  }
}

function validateEvals(errors, ids) {
  const data = readJson('archive/evals.json');
  const seen = new Set();
  const items = [];
  (data.reading || []).forEach((item, index) => items.push([item, `archive/evals.json reading[${index}]`]));
  (data.groups || []).forEach((group, groupIndex) => {
    if (!group.id || !group.title || !group.sec) errors.push(`archive/evals.json groups[${groupIndex}] 缺少 id、title 或 sec`);
    (group.items || []).forEach((item, index) => items.push([item, `archive/evals.json groups[${groupIndex}].items[${index}]`]));
  });
  if (!items.length) errors.push('archive/evals.json 没有条目');
  for (const [item, where] of items) {
    if (!item.id || !ID_RE.test(item.id)) errors.push(`${where} 缺少合法 id`);
    else if (seen.has(item.id)) errors.push(`${where} id 重复：${item.id}`);
    else seen.add(item.id);
    for (const key of ['abbr', 'expansion', 'plain', 'score', 'caveat', 'source']) {
      if (!item[key]) errors.push(`${where} 缺少 ${key}`);
    }
    if (item.source && !/^https?:\/\//.test(item.source)) errors.push(`${where} 的 source 需要是 URL`);
    if (item.eventId && !ids.has(item.eventId)) errors.push(`${where} 找不到全景事件：${item.eventId}`);
  }
  if (!Array.isArray(data.deferred) || !data.deferred.length) errors.push('archive/evals.json 缺少 deferred');
  for (const item of data.deferred || []) {
    if (!item.id || !item.title || !item.reason) errors.push('evals deferred 有条目缺少 id、title 或 reason');
  }
}

function claimError(item, ids) {
  if (!item.source && !item.eventId) return '缺少 source 或 eventId';
  if (item.eventId && !ids.has(item.eventId)) return `找不到全景事件：${item.eventId}`;
  return '';
}

function selfTest() {
  const ids = new Map([['h100-2022', 'history/era-5.json']]);
  const cases = [
    [claimError({ title: '无来源' }, ids), '缺少 source 或 eventId'],
    [claimError({ eventId: 'missing-id' }, ids), '找不到全景事件：missing-id'],
    [claimError({ eventId: 'h100-2022' }, ids), ''],
    [inboxError('draft.json', { status: 'draft' }), ''],
    [inboxError('ok.json', { status: 'confirmed' }), 'inbox/ok.json 已确认但没有 source，不能进入发布'],
    [inboxError('sourced.json', { status: 'confirmed', source: 'https://example.com' }), ''],
  ];
  const failed = cases.filter(([actual, expected]) => actual !== expected);
  if (failed.length) {
    console.error(failed);
    process.exit(1);
  }
  console.log('self-test ok');
}

if (process.argv.includes('--self-test')) {
  selfTest();
} else {
  const errors = validateAll();
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('档案检查通过');
}
