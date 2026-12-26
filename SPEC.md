# 《野遇 · 武汉万物图鉴》项目规格说明书（SPEC.md）

> 2026 π客松「我爱你」参赛作品｜现实版宝可梦自然图鉴 × 轻游戏化城市探索分布 × 重逢记忆
> 核心立意：呼应评委原话——*“我们能训练模型识别上千种鸟，但春天来临时，你只想知道窗外那两只鸟，是不是去年春天你看见的那两只。”*
> **爱这个世界，从记住路边一朵叫不出名字的花、和窗外再次重逢的那只鸟开始。**

---

## 1. 产品定位与核心原则（MVP 范围锁定）
- **形态**：移动端/桌面端自适应 Web 应用（Vite + React + TS + Tailwind + Leaflet + FastAPI）
- **明确砍掉（防膨胀）**：**不做 3D 炫光特效卡片**、不做复杂账号注册、不做重型数据库（用本地 JSON 持久化）。
- **核心差异化（区别于百度识图/形色）**：
  1. **真实武汉 5,244 种野生生物底库**（基于开源公民科学库 iNaturalist `place_id=27985`，本地预置 Top 150 高频+代表物种与真实目击经纬度，断网也能丝滑运行）；
  2. **科学稀有度公式**：基于武汉真实观测频次 `count` 计算 `N / R / SR / SSR`（`>=80` N、`20~79` R、`5~19` SR、`<5` 或名录外隐藏物种 SSR）+ 跨区域目击触发「✨ 异地奇遇」标签；
  3. **重逢机制 & 专属命名**：再次拍到同种生物触发「✨ 第 N 次重逢」时间线，可起专属昵称（如“图书馆胖喜鹊”）、写相遇心情、绑定 3 秒现场环境录音；
  4. **轻游戏化探索分布地图**：基于 Leaflet 的武汉探索地图——展示各区域“野生出没草丛热点”与已探索点亮足迹，搭配每日 3 个轻量自然寻宝任务。

---

## 2. 核心页面与交互流（3 个主 Tab，极简清晰）

### Tab 1：探索捕捉（首页 / 核心闭环）
1. 顶部显示当前收集进度（如 `已点亮 4 / 150`）+ **今日自然寻宝小任务**（3 条，完成后高亮打勾）。
2. 中央「拍照 / 上传发现」大按钮（支持调用手机摄像头或选本地图片）+ **底部 4 张预置武汉生物示例图一键体验**（确保路演现场秒测零翻车！）。
3. 点击识别后展示简洁扫描动效 → 弹出**干净精致的 2D 复古博物志图鉴卡**：
   - 物种中文名、拉丁学名、类群图标（鸟/植物/昆虫/两栖/真菌/哺乳）
   - 稀有度徽章（`N / R / SR / SSR`）+ 武汉真实观测次数说明（例：“武汉累计记录 146 次 · 常见邻家老友”）
   - 若已收集过该物种，高亮显示 **✨「第 N 次重逢」** 提示条
   - AI 生成的一句温暖拟人化相遇寄语 + 极简生态小贴士
   - 允许**手动微调物种名**（防识别偏差）
   - **收入图鉴表单**：输入专属昵称（可选）、相遇地点（默认光谷大悦城 / 东湖 / 校内下拉快选）、一句此刻心情、可选按住录 3 秒环境音 → 点击「收入图鉴」点亮进度并触发任务检测！

### Tab 2：武汉图鉴（宝可梦网格收藏墙）
1. 顶部支持按分类筛选（全部 / 鸟类 / 植物 / 昆虫 / 其他 / 仅看已点亮）与稀有度筛选。
2. 网格卡片呈现：
   - **未解锁**：灰色暗影轮廓 + 编号 `#001` + `???` + 稀有度边框提示（经典宝可梦图鉴感！）；
   - **已解锁**：实拍照片/官方图 + 物种名 + 专属昵称 + 稀有度角标 + 相遇次数 `×N`。
3. 点击已解锁卡片打开**详情弹窗**：查看全部「重逢时间线」（每次相遇的时间、地点、照片、心情、播放 3 秒环境录音）以及该物种在武汉的常见出没提示。

### Tab 3：探索分布（轻游戏化武汉生态地图）
1. 使用 **Leaflet + OpenStreetMap / 高德/暗色优雅底图** 聚焦武汉（中心 `[30.52, 114.36]`，覆覆盖东湖、光谷、武大/华科、江滩）。
2. **轻游戏化探索机制**：
   - **野生出没草丛（Hotspots）**：把武汉 6 个经典片区（东湖绿道、光谷大悦城周边、珞珈山/武大、喻家山/华科、汉口江滩、武汉植物园）显示为**「探索热区圆圈」**，点击热区可查看“此地高概率出没的生物剪影 & 稀有度提示”以及该区当前探索完成度（如 `2/8`）；
   - **已点亮足迹图钉**：玩家每次捕捉都在地图上点亮一枚彩色物种图标，未探索的片区呈柔和迷雾态，探索后逐渐点亮！
   - 支持点击地图上任意点位直接模拟“在此处拍照探索”。

---

## 3. 技术栈与目录硬隔离

### `backend/`（Python 3.12 `uv` + FastAPI）
- 端口：`http://localhost:8000`，全源 CORS (`allow_origins=["*"]`)
- 数据文件：
  - `backend/data/wuhan_dex.json`：从 iNaturalist API 拉取的真实武汉物种库（Top 150，含中英文名、学名、类别、图片、观测数、稀有度、出没热点区）
  - `backend/data/captures.json`：本地持久化保存玩家的捕捉、重逢记录、昵称、心情与 base64 短音频（预置 3 条演示记录让首次打开就有丰富画面！）
- 多模态识图引擎：优先调用环境变量 `LLM_BASE_URL` / `LLM_API_KEY`（兼容 OpenAI Responses / Chat Completions 视觉接口，自动读取 `~/.codex/config.toml` 或 `.env` 配置），**若无 Key 或请求超时自动降级至智能关键词/文件名+武汉物种库匹配兜底**，确保 100% 不报错！

### `frontend/`（Vite + React + TypeScript + Tailwind CSS + Leaflet）
- 端口：`http://localhost:5173`，Vite 代理 `/api` 到 `http://localhost:8000`
- 美术风格：**复古清新博物志手账风**（米白纸感底色 `#FAF7F0`、森林墨绿主色 `#1E4D3B`、暖琥珀点缀 `#D97706`、清晰的 `N/R/SR/SSR` 色彩层级），干净、高质感、不用重型 3D。

---

## 4. 前后端 JSON 接口契约（严格一致）

### 1. 获取图鉴总览与进度：`GET /api/dex`
- 可选 Query：`category`, `rarity`, `unlocked_only`
- Response:
```json
{
  "city": "武汉",
  "total_city_species": 5244,
  "dex_size": 150,
  "unlocked_count": 3,
  "quests": [
    { "id": "q1", "title": "遇见 1 种鸟类朋友", "progress": 1, "target": 1, "done": true },
    { "id": "q2", "title": "解锁 1 位 R 级及以上生物", "progress": 1, "target": 1, "done": true },
    { "id": "q3", "title": "为 1 位老朋友触发重逢记录", "progress": 0, "target": 1, "done": false }
  ],
  "entries": [
    {
      "dex_no": 1,
      "taxon_id": 144505,
      "name_zh": "鹊鸲",
      "name_sci": "Copsychus saularis",
      "category": "鸟类",
      "iconic_taxon": "Aves",
      "wuhan_count": 246,
      "rarity": "N",
      "rarity_label": "邻家老友",
      "photo_url": "https://...",
      "zones": ["东湖绿道", "珞珈山"],
      "unlocked": true,
      "encounter_count": 2,
      "nickname": "图书馆胖喜鹊",
      "last_seen": "2026-12-26 11:30",
      "captures": []
    }
  ]
}
```

### 2. AI 拍照识物 & 稀有度/重逢判定：`POST /api/identify`
- Request JSON:
```json
{
  "image_base64": "data:image/jpeg;base64,...",
  "zone": "光谷大悦城周边",
  "lat": 30.498,
  "lng": 114.488,
  "preset_taxon_id": null
}
```
- Response JSON:
```json
{
  "matched": true,
  "taxon_id": 144505,
  "dex_no": 1,
  "name_zh": "鹊鸲",
  "name_sci": "Copsychus saularis",
  "category": "鸟类",
  "wuhan_count": 246,
  "rarity": "N",
  "rarity_label": "邻家老友",
  "rarity_reason": "武汉累计记录 246 次，是校园与公园里最亲切的常客",
  "is_shiny_offzone": false,
  "is_reunion": true,
  "previous_encounters": 1,
  "last_seen_hint": "上次遇见它是在 东湖绿道（2026-12-25）",
  "suggested_nickname": "尾巴爱翘的小黑鸟",
  "poetic_quote": "它在枝头甩了甩尾巴，好像在说：今天也没忘记抬头看我呀。",
  "fun_fact": "鹊鸲又叫四喜儿，清晨歌声清脆，特别喜欢在人类生活区附近活动。",
  "confidence": 0.92,
  "provider": "vision-llm"
}
```

### 3. 保存捕捉 / 相遇记录：`POST /api/captures`
- Request JSON:
```json
{
  "taxon_id": 144505,
  "name_zh": "鹊鸲",
  "name_sci": "Copsychus saularis",
  "category": "鸟类",
  "rarity": "N",
  "nickname": "大悦城小黑鸟",
  "note": "写代码累了出门透气偶遇的！",
  "zone": "光谷大悦城周边",
  "lat": 30.498,
  "lng": 114.488,
  "photo_data": "data:image/jpeg;base64,...",
  "audio_data": null,
  "poetic_quote": "...",
  "fun_fact": "..."
}
```
- Response JSON: `{ "ok": true, "capture_id": "cap_xxx", "is_reunion": true, "encounter_count": 2, "quests": [...] }`

### 4. 获取轻游戏化武汉探索分布地图：`GET /api/map`
- Response JSON:
```json
{
  "center": [30.52, 114.36],
  "zones": [
    {
      "id": "east_lake",
      "name": "东湖绿道",
      "lat": 30.553,
      "lng": 114.412,
      "radius_m": 2200,
      "discovered": true,
      "unlocked_in_zone": 2,
      "total_featured": 8,
      "featured_species": [
        { "taxon_id": 144505, "name_zh": "鹊鸲", "rarity": "N", "unlocked": true }
      ]
    }
  ],
  "captures": [
    { "id": "cap_1", "taxon_id": 144505, "name_zh": "鹊鸲", "nickname": "东湖小黑", "rarity": "N", "lat": 30.554, "lng": 114.415, "zone": "东湖绿道", "created_at": "2026-12-25 16:20", "note": "..." }
  ]
}
```
