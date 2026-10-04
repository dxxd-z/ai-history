# AI 发展学习档案

用于学习与追踪 AI 行业历史的本地交互页面。

## 页面

- `ai-history.html`：发展全景、详细时间线、技术维度与知识测验。
- `history.html`：历史分期学习页面。
- `claude-code-history.html`、`claude-code-versions.html`：Claude Code 历史与版本档案。
- `events/ai-2026.html`、`events/ai-q3-2026.html`：行业事件档案。

HTML 页面可以在浏览器中直接打开，无需安装应用依赖。

## 更新发展全景

历史数据位于 `history/era-1.json` 至 `history/era-5.json`；2026 年事件来自 `events/ai-2026.html`。修改对应源文件或 `build-ai-history.js` 后，使用 Node.js 生成页面：

```sh
node --check build-ai-history.js
node build-ai-history.js
```

生成的 `ai-history.html` 也纳入版本管理，使每个版本都可以直接浏览。事件资料保留原有来源与待核标记，引用前应核验。

## 提交与同步

每次更新完成后，先执行适合改动的检查，再提交并推送到当前分支。只暂存本次改动涉及的文件，使用说明用途的 commit 信息。具体协作规则见 `AGENTS.md`。

系统缓存、依赖目录、环境变量文件和密钥文件由 `.gitignore` 排除。

目标仓库：[dxxd-z/ai-history](https://github.com/dxxd-z/ai-history)，维护分支为 `main`。

目前通过已连接的 `dxxd-z` GitHub 插件同步内容。本地 Git 提交保留；插件生成的远程 commit 编号与本地编号不同，同步时核对两边的文件树一致。后续更新应先检查远程最新版本，在其基础上提交，并报告实际远程 commit。恢复本机 Git 访问后，应合并已有远程历史再正常推送，保留两边的版本记录。
