# 舍友 Codex 一键协作配置指令

> 把下面整段内容直接复制发给舍友的 Codex，它会自动完成环境检查、克隆共享仓库、读取项目规范并进入协作状态。（前提：先在 GitHub 仓库里把舍友加为 Collaborator，舍友接受邀请后再运行。）

```markdown
请你帮我配置 2026 π客松黑客松的本地协作开发环境，并接入团队共享仓库，严格按以下步骤执行：

### 1. 检查本地环境与磁盘空间
- 检查 `git`、`node`、`pnpm`、`python`、`uv` 是否可用，并检查各盘符剩余空间。
- 如果 C 盘剩余空间小于 10GB，优先选择空间充足的非系统盘（如 D 盘或 E 盘）作为工作目录，并把 `npm`/`pnpm`/`uv` 缓存配置到该盘。
- 如有缺失的核心工具（如 `pnpm` 或 `uv`），先告诉我或帮我安装。

### 2. 克隆团队共享 GitHub 私有仓库
- 仓库地址：`https://github.com/li-goxu/hackathon-project-2026.git`
- 将仓库克隆到本地空闲盘符目录（例如 `D:\hackathon-project-2026` 或 `E:\hackathon-project-2026`）。
- 如果 `git clone` 提示需要权限/登录，提醒我先确认已接受 GitHub Collaborator 邀请并完成 `gh auth login` 或 Git 凭据登录。
- 检查我的 `git config user.name` 和 `user.email`，如未配置则提醒我设置。

### 3. 阅读团队共享规范（改代码前必读）
克隆完成后，立即阅读仓库根目录下的：
1. `AGENTS.md`（多 Agent 目录硬隔离与 MVP 铁律）
2. `SPEC.md`（项目规格说明书与前后端 JSON 接口契约）
3. `BACKLOG.md`（当前任务队列）

### 4. 双人协作防冲突铁律
- 请先向我确认本次我负责哪个目录（`frontend/` 前端 或 `backend/` 后端），之后**严格只修改我负责的目录**，不要擅自改动队友目录或 `SPEC.md` 中的既定接口字段。
- 每次开工前先执行：`git pull --rebase origin main`
- 每完成一个小功能、确认构建无报错后再提交推送：
  `git add -A && git commit -m "feat(<模块>): <简短说明>" && git push origin main`
- 严禁提交 `.env`、`node_modules/`、`.venv/` 等敏感或大体积文件（已配置 `.gitignore`）。

### 5. 输出就绪报告
全部检查并克隆完成后，用简洁清单告诉我：
- 本地工具版本与仓库路径
- 当前 `SPEC.md` 和 `BACKLOG.md` 的状态
- 问我“这次负责前端还是后端”，等待我下达第一个开发任务。
```
