# 2026 π客松项目工作区（主题：「我爱你」）

## 目录结构

```text
E:\黑客松\
├── village-demo\          # 【当前主项目】3D 山村委托《哪一段要带走》（Vite + Three.js）
├── archive\               # 【历史原型归档】
│   ├── wuhan-pokedex\     # 备选方案 A：野遇·武汉万物图鉴（前后端完整版）
│   ├── scene-3d\          # 3A 电影雨夜光影实验《听潮巷》
│   └── echo-hotel\        # 备选方案 B：《回声旅馆》策划稿
├── docs\                  # 【文档资料库】
│   ├── ideas\             # 创意收集、排名、原始构想全文
│   └── guides\            # 协作与作战指南
├── tools\                 # 【自动化脚本】autoloop.ps1 / scout.ps1 / auto-sync.mjs
├── AGENTS.md              # AI 协作规范
├── BACKLOG.md             # 任务队列
└── README.md              # 本说明文档
```

---

## 如何试玩 `village-demo`（不要直接双击 `index.html`！）

`village-demo` 是 Vite + TypeScript 项目，浏览器直接双击 `index.html` 无法解析 `.ts` 和 ES Module（会白屏）。正确打开方式：

1. 在主机启动开发服务：
   ```powershell
   cd E:\黑客松\village-demo
   npm run dev
   ```
2. 浏览器访问：
   - **本机**：`http://localhost:5175`
   - **同热点舍友**：`http://192.168.184.101:5175`

### 游戏快捷键（路演/调试用）
- `WASD` 漫步 · 鼠标环视 · `E` 交互
- `1` 主角凌乱小屋开局 · `2` 坡下老屋门框 · `3` 新家白墙比位置 · `4` 暮色暖灯归家
- `H` 隐藏界面 · `M` 静音切换
