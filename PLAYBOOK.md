# 2026 π客松「Antigravity + Codex」混合外挂作战手册

## 一、省额度黄金分工（Antigravity 剩 65% 周额度完全够用）
- **Antigravity（大脑 / 总控，占 ~20% 消耗）**：
  - 破题联网调研、定选题、生成 `SPEC.md`
  - 复杂联调、疑难 Bug 救火、浏览器自动验收
  - 最终路演逐字稿 + PPT 大纲生成
- **Codex CLI（主力写代码 Worker，占 ~80% 消耗）**：
  - 两个终端并行：终端 A 专写 `frontend/`，终端 B 专写 `backend/`
  - 或由 Antigravity 在终端调用 `codex exec` 派发大块编码任务，Antigravity 只审查结果

---

## 二、明天开赛 5 分钟起手命令

### 1. 初始化项目目录与 GitHub 仓库
```powershell
cd E:\hackathon-2026
mkdir frontend, backend, docs
git init
gh repo create paikathon-2026 --private --source=. --remote=origin
```

### 2. 起前端脚手架（极速 pnpm）
```powershell
cd E:\hackathon-2026\frontend
pnpm create vite . --template react-ts
pnpm install
```

### 3. 起后端脚手架（极速 uv + FastAPI）
```powershell
cd E:\hackathon-2026\backend
uv init
uv add fastapi uvicorn pydantic python-dotenv openai
```

---

## 三、双开 Codex 并行开发（零冲突）

- **终端 1（前端 Worker）**：
  > 请先阅读根目录 `AGENTS.md` 和 `SPEC.md`。你只负责 `frontend/` 目录。请先用 Mock 数据把主流程页面和酷炫交互动效做出来，视觉风格按 `SPEC.md` 执行，不要改动 `backend/`。

- **终端 2（后端 Worker）**：
  > 请先阅读根目录 `AGENTS.md` 和 `SPEC.md`。你只负责 `backend/` 目录。请用 FastAPI 严格按 `SPEC.md` 里的接口契约实现所有接口并配好 CORS，不要改动 `frontend/`。

- **或者用 Antigravity 派发非交互任务给 Codex（省反重力额度）**：
  ```powershell
  codex exec "阅读 AGENTS.md 和 SPEC.md，只修改 frontend/ 目录，完成首页和核心交互组件"
  ```

---

## 四、路演部署与公网穿透（12/27 必用）

### 1. 零注册一键生成 HTTPS 公网链接（手机扫码/摄像头/麦克风必备）
```powershell
# 假设前端跑在 5173 端口
cloudflared tunnel --url http://localhost:5173
```

### 2. 一键部署前端到 Vercel
```powershell
cd E:\hackathon-2026\frontend
vercel --prod
```

### 3. 防翻车提醒
- 每跑通一个小里程碑立刻 `git add . ; git commit -m "milestone: xxx"`
- **12/27 12:00 坚决封版**，停写新功能，录一段 1 分钟流畅操作视频放进 `docs/` 兜底！
