# 看见彼此（原名：留一截春天 · 一碗热面）—— 2026 π客松参赛作品

> **赛题主题**：「我爱你」  
> **作品类型**：纯前端零后端写实 3D 第一人称邻里生活叙事游戏（Three.js + Poly Haven CC0 PBR + 活态社区模拟系统）

## 一、快速运行（评委零配置体验）

本项目已打包为**单文件离线可运行版本**，无需安装 Node、无需配置环境、无需联网或登录：

1. 直接下载或打开本仓库中的 **[frontend/neighborhood-demo/outputs/home.html](frontend/neighborhood-demo/outputs/home.html)**；
2. 使用开启 WebGL 2 的桌面版 **Edge / Chrome** 浏览器双击打开（首次加载内嵌 3D 纹理与模型需等待数秒解码）；
3. 如需快速体验全部核心亮点，点击主菜单 **「演示选段」** 或游戏中按 **`F2`**，即可在 8 个独立演示节点间一键切换。

### 推荐 2 分钟评审路线（按 `F2` 切换）
- **选段 1 / 开场**：主角「陈默」冷清凌乱的 203 室卧室（写实 PBR 材质、百叶窗光影、可交互物件）
- **选段 4（门外的谈话）**：按 **`F3`** 打开社区记忆与信息传播观察面板，直观看到 NPC 之间的关系与传话链
- **选段 5（送花种）**：体验送礼、对话与**负面/婉拒自由选择**（可拒绝、恶作剧、甚至倒掉陈伯送的面并面临还碗时的诚实或隐瞒抉择）
- **选段 7（回礼）& 选段 8（晚饭）**：三天连续生活流后的关系回响——邻居悄悄改变主角的生活环境，从独居吃泡面到被邀请坐下一起吃一碗热面

---

## 二、核心操作说明

- **移动与视角**：`WASD` 移动，点击画面锁定光标后移动鼠标 360° 环顾，`Esc` 释放光标，滚轮调节视野
- **交互与引导**：中央白点瞄准物体按 `E` 互动；金色目标为当前主线（按 `R` 转向目标），薄荷绿为自由互动；按 `Q` 查看附近物件列表
- **生活细节互动**：203 室可开合双门衣柜、弹木琴（`Z` 听示范、`1–8` 回奏）、投纸团、开关灯与风扇、在床边休息跳转早/午/晚；走廊可投保龄球瓶（`B` 拿球、长按空格蓄力投掷）；陈伯家可浇花、煮蛋计时、听戏、分享水果
- **演示与系统键**：`F2` 8 段演示直跳 · `F3` 社区记忆/关系观察面板 · `F4` 暂停/恢复 · `F6` 重播 · `Tab` 暂停/切换画质档位（流畅/均衡/清晰）· `M` 静音 · `H` 隐藏界面

---

## 三、源码目录与重新构建

主项目位于 **[frontend/neighborhood-demo/](frontend/neighborhood-demo/)**（详见 [frontend/neighborhood-demo/README.md](frontend/neighborhood-demo/README.md)）：

```text
├── frontend/neighborhood-demo/    # 【主参赛作品】《看见彼此》完整源码与单文件成品
│   ├── outputs/home.html          # 直接双击运行的游戏成品（内嵌全部 PBR 纹理、角色与音频）
│   ├── work/bed/                  # 模块化源码（days.js / life.js / bonds.js / thoughts.js / first-meal.js / spring.js / game.js / sandbox.js / main.ts 等）
│   └── README.md                  # 完整玩法、架构与自动化测试说明
├── docs/                          # 创意调研与设计文档
├── tools/                         # 本地开发辅助与自动备份脚本
└── archive/                       # 赛事早期原型归档（scene-3d / wuhan-pokedex / echo-hotel）
```

### 从源码重新打包（Node.js 22+）
```powershell
cd frontend/neighborhood-demo/work/bed
# 仅修改剧情/交互/社区逻辑（scenes.js, game.js, sandbox.js, life.js, days.js 等）
node game.cjs

# 若修改了 203 室基底 main.ts，先安装依赖并重建基底
npm install
npm run build
node game.cjs
```

### 自动化测试
```powershell
cd frontend/neighborhood-demo/work/bed
node neighbourhood-test.cjs
node --expose-gc neighbourhood-test.cjs --spring
```

---

## 四、素材与开源许可声明
- Three.js（MIT License，详见 `frontend/neighborhood-demo/work/bed/THREE-LICENSE.txt`）
- 角色使用 Blender、MPFB 与 MakeHuman CC0 系统素材包制作
- 写实 PBR 材质与环境图来自 Poly Haven CC0 资源（`medieval_wood`、`plastered_wall_02`、`old_wood_floor`、`urban_street_01`）
