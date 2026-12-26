# 《野遇 · 城市自然百科与时空图鉴》项目规格说明书（SPEC.md v2）

> 2026 π客松「我爱你」参赛作品
> 核心定位：**相机即入口的城市自然百科 × 观测频率图鉴 × 自由缩放的全球物种时空迁徙/物候地图**
> 核心立意：从拍下身边的一朵花、一只鸟开始，既记住它与你的每一次重逢，也在世界地图与四季时间轴里，看见无数生命如何在时间里迁徙、开花、结果、与我们共度四季。

---

## 1. 三大核心页面（极简纯粹、移动端优先）

### 页面 1：拍照识物（默认首页 — 点进去就是相机！）
1. **沉浸式复古取景相机界面**：
   - 优先调用实时摄像头（`getUserMedia({ video: { facingMode: "environment" } })`），呈现干净的取景框 + 醒目圆形快门按钮；
   - 左下角提供「从相册选图」，右下角/底部提供简洁的 **4 张武汉精选物种一键体验条**（涵盖迁徙候鸟、开花结果植物、武汉常见留鸟），当设备无摄像头或未授权时无缝呈现优雅的取景引导区，绝不报错白屏。
2. **拍完识别 → 自动解锁图鉴**：
   - 拍照或选图后展示简洁扫描动效，调用 `POST /api/identify`；
   - **识别成功后自动解锁对应物种并写入图鉴记录**（无需额外确认就能完成解锁！），弹出干净的 **2D 复古自然百科解锁卡**：
     - 物种实拍/参考图、中文名、拉丁学名、类群图标
     - **所在城市观测频率稀有度徽章**（`N / R / SR / SSR` + 透明数据依据，例：`武汉目击 246 次 · 全城排第 1 名`）
     - 若已解锁过，顶部高亮 **✨ 第 N 次重逢**；支持点击手动微调物种名
     - **核心博物科普**：简明辨认特征、生态习性、温柔相处/保护提示
     - 可折叠「记录此刻手账」（可选填专属昵称、一句心情、3 秒现场环境录音，保存后更新本次记录）
     - 底部直达主按钮：**「🌍 查看它的时空分布与四季变化」**（一键带 `taxon_id` 跳转至页面 3！）

---

### 页面 2：城市图鉴 & 博物百科（按所在城市动态呈现）
1. **城市切换与全城百科搜索**：
   - 顶部支持**切换当前城市**（默认 **武汉 `27985`**，支持一键切换 **北京、上海、成都、广州、深圳**，后端通过 iNaturalist 实时拉取并缓存该城市物种名录）；
   - 显示收集进度条（如 `武汉图鉴已解锁 4 / 150 · 全城共记录 5,244 种`）；
   - **实时百科搜索框**：既可过滤本市图鉴，也可实时检索该城市全部数千种生物的百科条目。
2. **基于「观测频率 / 排名分位数」的科学分级**：
   - 摒弃写死次数的硬编码，统一按**该城市真实观测频率排名分位数**计算 `N / R / SR / SSR`：
     - `N（邻家老友）`：城市目击频率排名前 1%（或前 25 名）
     - `R（偶遇惊喜）`：城市目击频率排名 1% ~ 5%（或 26 ~ 90 名）
     - `SR（城市秘境）`：城市目击频率排名 5% ~ 20%
     - `SSR（旷世奇遇）`：城市目击频率后 80% / 极罕见 / 名录外隐藏物种 / 重点保护物种
3. **宝可梦图鉴网格 + 完整博物百科详情**：
   - 分类筛选（全部 / 鸟类 / 植物 / 昆虫 / 其他 / 已解锁）+ 稀有度筛选；
   - 未解锁呈柔和灰影 `???` + 编号 + 稀有度标，已解锁呈清晰 2D 博物卡 + 昵称 + 相遇 `×N`；
   - **点击任意物种（无论已解锁还是未解锁）**均可打开**完整「自然博物百科详情页」**：
     - 完整分类学谱系（界 → 门 → 纲 → 目 → 科 → 属）
     - 观测数据（本市目击次数与全城排名、全球目击总量、IUCN 保护状态）
     - 形态辨认要点（3 条）、生境与季节规律、温柔相处与保护提醒、维基百科/iNaturalist 来源链接
     - 若已解锁：展示个人**「重逢时间线」**（历次照片、心情、播放 3 秒环境音）
     - 底部醒目按钮：**「🌍 在地图上看它的分布与时间轴」**

---

### 页面 3：自由缩放时空分布地图（核心技术亮点！）
1. **自由缩放全球 / 全国分布地图（不局限于单城！）**：
   - 全屏 Leaflet 地图（高德中文底图，支持 `minZoom: 2` 到 `maxZoom: 16` 自由缩放，顶部提供快捷视角按钮：`当前城市` / `全中国` / `全球`）；
   - **顶部物种选择器**：展示当前选中物种 + 快捷示范切换按钮（如 **迁徙候鸟·豆雁**、**开花结果·构树**、**四季留鸟·鹊鸲**、**普通翠鸟**）+ 搜索切换图鉴内任意物种。
2. **实时科研级热力分布图层**：
   - 直接叠加 iNaturalist 官方免费热力分布瓦片：
     - 按月份：`https://api.inaturalist.org/v1/colored_heatmap/{z}/{x}/{y}.png?taxon_id={tid}&month={m}`
     - 按年份：`https://api.inaturalist.org/v1/colored_heatmap/{z}/{x}/{y}.png?taxon_id={tid}&year={y}`
     - 若为植物且用户切换物候过滤：支持追加 `&term_id=12&term_value_id=13`（🌸 开花分布）或 `&term_id=12&term_value_id=14`（🍒 结果分布）！
   - 同步在地图上标注用户自己在现实中拍下该物种的足迹点（若有）。
3. **底部交互式时空变迁时间轴**：
   - 双时间模式切换：**「四季月份（1月 – 12月）」** | **「历年变迁（2016 – 2026）」**；
   - 提供 **▶ 自动播放 / 暂停** 按钮与拖动滑块，实时切换地图热力分布与上方状态曲线：
     - **鸟类 / 动物模式**：上方渲染 12 个月活跃度折线/柱状图，实时显示当月生态迁徙状态标签（如 `1月 · ❄️ 飞抵长江流域越冬` → `4月 · 🪽 春季北迁` → `7月 · ☀️ 北方繁殖季` → `11月 · 🍂 秋季南迁归来`），拖动滑块可亲眼看到候鸟热力云在地图上**真实南北大迁徙**！
     - **植物模式**：上方渲染双序列 **🌸 开花期 vs 🍒 结果期** 12 个月真实物候曲线，实时高亮当月物候阶段（如 `3–4月 · 🌸 盛花期`、`6–7月 · 🍒 盛果期`、`11–1月 · 🍂 休眠越冬期`），并可一键切换查看“全部 / 仅看开花 / 仅看结果”分布！

---

## 2. 技术栈与目录硬隔离

### `backend/`（Python 3.12 `uv` + FastAPI）
- 端口：`http://localhost:8000`，全源 CORS
- 真实数据源：`backend/data/wuhan_dex.json`（武汉离线兜底）+ 实时调用 `api.inaturalist.org/v1`（带内存/磁盘缓存与断网降级）
- 核心 API 契约（全部前缀 `/api`）：
  1. `GET /api/health` → `{"ok": true}`
  2. `GET /api/cities` → 返回预置城市列表（含 `place_id`, `name`, `lat`, `lng`）
  3. `GET /api/dex?city_id=27985&q=&category=&rarity=&unlocked_only=` →
     - 返回 `{ city_id, city, lat, lng, total_city_species, dex_size, unlocked_count, presets, entries }`
     - 每条 `entry` 必含：`dex_no, taxon_id, name_zh, name_sci, category, iconic_taxon, city_count, rank, freq_pct, rarity, rarity_label, rarity_reason, photo_url, unlocked, encounter_count, nickname, last_seen, captures`
     - `presets` 固定包含 4 个精选高表现力物种（至少含 1 只典型迁徙候鸟如 `豆雁` 或 `红嘴鸥`、1 种典型开花结果植物如 `构树`、1 只武汉留鸟如 `鹊鸲`、1 种高颜值物种如 `普通翠鸟`）
  4. `GET /api/species/{taxon_id}/encyclopedia?city_id=27985` →
     - 返回完整博物百科 + 实时时间轴数据：
     ```json
     {
       "taxon_id": 128032,
       "name_zh": "构树",
       "name_sci": "Broussonetia papyrifera",
       "category": "植物",
       "iconic_taxon": "Plantae",
       "photo_url": "...",
       "city": "武汉",
       "city_count": 78,
       "rank": 29,
       "freq_pct": 0.42,
       "rarity": "R",
       "rarity_label": "偶遇惊喜",
       "rarity_reason": "武汉累计目击 78 次（全城 5,244 种排第 29）",
       "global_observations": 18500,
       "conservation_status": "无危 (LC)",
       "taxonomy": [
         {"rank": "门", "name_zh": "维管植物门", "name_sci": "Tracheophyta"},
         {"rank": "科", "name_zh": "桑科", "name_sci": "Moraceae"}
       ],
       "summary": "...",
       "identification_tips": ["...", "...", "..."],
       "habitat_season": "...",
       "gentle_reminder": "...",
       "wikipedia_url": "...",
       "timeline": {
         "mode_hint": "plant",
         "monthly_global": {"1": 100, "2": 120, "...": 0, "12": 90},
         "monthly_city": {"1": 5, "...": 0, "12": 4},
         "yearly_city": {"2016": 1, "...": 0, "2026": 22},
         "phenology": {
           "flowering": {"1": 13, "3": 221, "4": 213, "...": 0},
           "fruiting": {"5": 136, "6": 428, "7": 290, "...": 0}
         },
         "month_labels": {
           "1": "🍂 休眠越冬期",
           "4": "🌸 盛花期",
           "6": "🍒 盛果期"
         }
       },
       "heatmap_base_url": "https://api.inaturalist.org/v1/colored_heatmap/{z}/{x}/{y}.png?taxon_id=128032",
       "user_captures": []
     }
     ```
  5. `POST /api/identify` →
     - Request: `{ image_base64, city_id, preset_taxon_id, lat, lng, place_label }`
     - **识别完成后默认自动解锁并持久化一条捕捉记录**（返回 `capture_id`, `auto_unlocked: true`, `is_reunion`, `encounter_count`, 以及该物种的精简百科字段 `summary`, `identification_tips`, `gentle_reminder`, `rarity`, `rarity_reason`, `rank`, `freq_pct`, `poetic_quote`）。
  6. `PATCH /api/captures/{capture_id}`（同时兼容 `POST /api/captures`）→
     - 用于给刚刚自动解锁的记录补充/修改 `name_zh`（微调物种名）、`nickname`、`note`、`audio_data`、`place_label`。

### `frontend/`（Vite + React + TS + Tailwind + Leaflet + Lucide）
- 端口：`http://localhost:5173`，Vite 代理 `/api` 到 `http://localhost:8000`，保留 `host: true, allowedHosts: true`。
- 美术风格：**复古清新博物志手账风**（纸感米白 `#FAF7F0` + 森林墨绿 `#1E4D3B` + 暖琥珀 `#D97706`，无 3D 卡片，干净、留白舒适、移动端竖屏手感极佳！）。
