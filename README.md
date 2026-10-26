# AI 发展学习档案

用于学习与追踪 AI 行业历史的本地交互页面。

## 页面

- `ai-history.html`：发展全景。长期维护的行业长时段。
- `year/index.html`：年内发展，指向尚未收束的年份。每一年另有 `year/<年份>.html`，收束后仍保留。数据在 `archive/years/`。
- `companies/`：公司档案。数据在 `archive/companies/`。
- `nv/index.html`：NV 专题。英伟达数据中心的发展历程、GTC 与各地分会、GPU 路标、机架、POD、AI Factory、800 VDC 和网络。数据在 `archive/nv.json`。公司页不写芯片产品表。
- `products/`：产品档案。数据在 `archive/products/`。
- `models/index.html`：模型对照。跟到档案截止日期仍在对照的型号、开放方式、场景和百万 token 价格。数据在 `archive/models.json`。没有写下的单价不补。
- `research/`：前沿研究。数据在 `archive/research/`。
- `people/index.html`：人物志。仍在活动的意见领袖、原创思想者和前沿实践者，数据在 `archive/people/`。点开卡片展开简历生平、关键成就、关键观点和当前研究方向。
- `evals/index.html`：评测说明。大模型和智能体常用测试的缩写、全称、计分方式和版本边界，数据在 `archive/evals.json`。核不到全称的名称留在页尾。
- `papers/index.html`：论文精读。改变机制判断的论文与长文，含读法和边界，数据在 `archive/papers.json`。月志里的发布稿不自动收入。
- `study/index.html`：精进。人工智能、大模型和智能体的课程、书、教程、代码库、网站和账号，按入门、中级、高级分开，并写清每一级的前置知识。数据在 `archive/study.json`。星标清单和未核的整站教程不收入。
- `practice/index.html`：实务。按通用、判断、研究、读书、商业模式九宫格和 NotebookLM 整理的提示词，可筛选、搜索并复制。数据在 `archive/practice.json`。通用到 NotebookLM 按公开指南整理，不是厂商或个人发布的原提示词。判断一组收录苏格拉底提问、寓言写作、纵横分析、事实核查、专家会诊和双向钢人。
- `history.html`：1943–2025 历史分期。
- `claude-code-history.html`：Claude Code 完整研究与演进历史专档（含逐版本变更与核心功能官方手册直链）。
- `events/ai-2026.html`、`events/ai-q3-2026.html`：2026 年事件全档。

HTML 页面可以在浏览器中直接打开，无需安装应用依赖。站点根目录的 `index.html` 是档案目录。

公司档案里的公司 logo 取自 [aihot.news](https://aihot.news) 的 model providers 图标（原始地址为 `https://aihot.news/model-providers/<名>.svg`），保存到 `assets/logos/<公司id>.svg`，品牌 logo 版权归各公司所有。

## 更新发展全景

历史数据位于 `history/era-1.json` 至 `history/era-5.json`；2026 年事件来自 `events/ai-2026.html`。修改对应源文件或 `build-ai-history.js` 后，使用 Node.js 生成页面并刷新发布目录：

```sh
node --check build-ai-history.js
node --check scripts/publish-site.js
npm run build
```

`npm run build` 会先检查事件编号、来源和引用，再重新生成发展全景、年内发展、公司档案、产品档案、模型对照、前沿研究、NV 专题、人物志、评测说明、论文精读、精进和实务，然后把可浏览文件复制到 `dist/`。生成页面和 `dist/` 都纳入版本管理。事件资料保留原有来源与待核标记，引用前应核验。

年内判断写在 `archive/years/2026.json`，季度写到 Q4。1–9 月仍以月志为准。Q4 在出现完整月志之前，只把已经打开的官方发布写进该季和重点事件。这一年结束时，把 `status` 改成 `closed`，运行 `node scripts/close-year.js 2026`，再运行 `npm run build`。发展全景会收入「已收束的年度」，并链回 `year/2026.html`。进行中的年份不能收束。新的一年在 `archive/years/` 增加 JSON 后，年内发展首页改指新年，旧年页面保留。新公司、新产品和人物同样加 JSON 后重新构建。

## 部署到 Cloudflare

在 Cloudflare 控制台把本 GitHub 仓库连到 Pages 或 Workers 后，推送到 `main` 就会拉取并发布。线上文件来自 `dist/`，不包含构建脚本和历史 JSON 源数据。

### Pages

| 配置 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 构建命令 | `npm run build` |
| 构建输出目录 | `dist` |
| 根目录 | 留空 |

构建命令也可以填 `exit 0`。此时不会在 Cloudflare 上重新生成页面，发布的是仓库里已经提交的 `dist/`。

### Workers

`wrangler.jsonc` 把静态资源目录设为 `./dist`，项目没有 Worker 脚本。Workers Builds 连接本仓库时使用：

| 配置 | 值 |
| --- | --- |
| 生产分支 | `main` |
| 构建命令 | `npm run build` |
| 部署命令 | `npx wrangler deploy` |

根路径打开档案目录。不存在的路径返回 `dist/404.html`。

## 提交与同步

每次更新完成后，先执行适合改动的检查，再提交并推送到当前分支。只暂存本次改动涉及的文件，使用说明用途的 commit 信息。具体协作规则见 `AGENTS.md`。

系统缓存、依赖目录、环境变量文件和密钥文件由 `.gitignore` 排除。

目标仓库：[dxxd-z/ai-history](https://github.com/dxxd-z/ai-history)，维护分支为 `main`。

目前通过已连接的 `dxxd-z` GitHub 插件同步内容。本地 Git 提交保留；插件生成的远程 commit 编号与本地编号不同，同步时核对两边的文件树一致。后续更新应先检查远程最新版本，在其基础上提交，并报告实际远程 commit。恢复本机 Git 访问后，应合并已有远程历史再正常推送，保留两边的版本记录。
