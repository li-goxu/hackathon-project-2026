import json
import zlib
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from pathlib import Path
from threading import Lock
from uuid import uuid4

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from vision import recognize

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")
DATA = ROOT / "data"
DB = DATA / "captures.json"
CITY = json.loads((DATA / "wuhan_dex.json").read_text("utf-8-sig"))
ZONES = {z["name"]: z for z in CITY["zones"]}
BASE = {e["taxon_id"]: e for e in CITY["entries"]}
for entry in BASE.values():
    if entry["wuhan_count"] <= 6:
        entry.update(rarity="SSR", rarity_label="旷世奇遇")

STORIES = {
    204491: ("小翘尾", "我把尾巴一翘，向路过的你道声早。", "鹊鸲常在枝头翘起尾巴，也会跳到地面寻找昆虫。"),
    2599: ("湖边蓝宝石", "我掠过水面，把一抹蓝留给你。", "普通翠鸟常停在水边枝头，瞄准小鱼后俯冲入水。"),
    7009: ("北方来信", "飞过好远的路，终于在湖边见到你。", "豆雁是候鸟，越冬时常结群在湿地附近觅食。"),
    484596: ("裁叶师", "借一小片叶子，给孩子缝个摇篮。", "切叶蜂会裁下叶片，带回巢中筑造育幼室。"),
}
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
lock = Lock()


class Location(BaseModel):
    zone: str = "光谷大悦城周边"
    lat: float | None = None
    lng: float | None = None


class Identify(Location):
    preset_taxon_id: int | None = None
    image_base64: str | None = None
    filename: str = ""
    file_name: str = ""


class Capture(Location):
    taxon_id: int | None = None
    name_zh: str = ""
    name_sci: str = ""
    category: str = "其他"
    rarity: str = ""
    nickname: str | None = None
    note: str | None = None
    photo_data: str | None = None
    audio_data: str | None = None
    poetic_quote: str | None = None
    fun_fact: str | None = None


def now():
    return datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M")


def record(body, species):
    row = body.model_dump()
    for key in ("taxon_id", "name_sci", "category", "rarity"):
        row[key] = species[key]
    row["name_zh"] = body.name_zh.strip() or species["name_zh"]
    for axis, default in (("lat", 30.52), ("lng", 114.36)):
        if row[axis] is None:
            row[axis] = ZONES.get(body.zone, {}).get(axis, default)
    return dict(row, id="cap_" + uuid4().hex, created_at=now())


def write(rows):
    temp = DB.with_suffix(".tmp")
    temp.write_text(json.dumps(rows, ensure_ascii=False, indent=2), "utf-8")
    temp.replace(DB)


def seed():
    rows = []
    for tid, zone, note, offset in [
        (204491, "光谷大悦城周边", "等红灯时，听见它在树上唱歌。", .001),
        (2599, "东湖绿道", "湖面闪过一道蓝光。", .002),
        (7009, "东湖绿道", "骑到湖湾，远远看见一群冬天的客人。", -.003),
    ]:
        nickname, quote, fact = STORIES[tid]
        body = Capture(zone=zone, nickname=nickname, note=note, poetic_quote=quote,
                       fun_fact=fact, lat=ZONES[zone]["lat"] + offset, lng=ZONES[zone]["lng"] + offset)
        rows.append(record(body, BASE[tid]))
    write(rows)


if not DB.exists():
    seed()


def hidden(tid, zh, sci, category, number, photo=""):
    return dict(taxon_id=tid, dex_no=number, name_zh=zh, name_sci=sci, category=category,
                iconic_taxon="Unknown", wuhan_count=0, rarity="SSR", rarity_label="隐藏图鉴",
                zones=[], photo_url=photo or "")


def snapshot():
    rows = json.loads(DB.read_text("utf-8"))
    catalog = BASE.copy()
    history = {}
    for row in rows:
        tid = row["taxon_id"]
        if tid not in catalog:
            catalog[tid] = hidden(tid, row["name_zh"], row["name_sci"], row["category"],
                                  len(catalog) + 1, row["photo_data"])
        history.setdefault(tid, []).append(row)
    return rows, catalog, history


def quests(history):
    today = now()[:10]
    active = [group for group in history.values() if group[-1]["created_at"].startswith(today)]
    goals = [
        ("遇见 1 种鸟类朋友", any(g[-1]["category"] == "鸟类" for g in active)),
        ("解锁 1 位 R 级及以上生物", any(g[0]["created_at"].startswith(today)
                                      and g[0]["rarity"] != "N" for g in active)),
        ("为 1 位老朋友触发重逢记录", any(len(g) > 1 for g in active)),
    ]
    return [dict(id=f"q{i}", title=title, progress=int(done), target=1, done=done)
            for i, (title, done) in enumerate(goals, 1)]


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/dex")
def dex(category: str = "", rarity: str = "", unlocked_only: bool = False):
    _, catalog, history = snapshot()
    entries = []
    for tid, species in catalog.items():
        group = history.get(tid, [])
        cat = species["category"]
        if category == "其他":
            if cat in ("鸟类", "植物", "昆虫"):
                continue
        elif category not in ("", "全部", cat):
            continue
        if rarity not in ("", "全部", species["rarity"]) or (unlocked_only and not group):
            continue
        nickname = next((r["nickname"] for r in reversed(group) if r["nickname"]), None)
        entries.append(dict(species, unlocked=bool(group), encounter_count=len(group),
                            nickname=nickname, last_seen=group[-1]["created_at"] if group else None,
                            captures=group[::-1]))
    return dict(city=CITY["city"], total_city_species=CITY["total_city_species"],
                dex_size=len(catalog), unlocked_count=len(history), quests=quests(history),
                entries=entries, presets=[BASE[t] for t in STORIES])


def match(catalog, zh, sci, filename=False):
    text = zh.lower().replace("_", " ").replace("-", " ")
    for e in sorted(catalog.values(), key=lambda x: -len(x["name_zh"])):
        if text == e["name_zh"] or (sci and sci.lower() == e["name_sci"].lower()):
            return e
        if filename and (e["name_zh"] in text or (e["name_sci"] and e["name_sci"].lower() in text)):
            return e
    for e in catalog.values():
        if sci and SequenceMatcher(None, sci.lower(), e["name_sci"].lower()).ratio() >= .94:
            return e
        if len(zh) >= 3 and len(e["name_zh"]) >= 3 and e["name_zh"] in zh:
            return e


def hidden_id(zh, sci):
    return -1 - zlib.crc32((sci or zh).strip().lower().encode())


@app.post("/api/identify")
async def identify(body: Identify):
    preset = body.preset_taxon_id
    obs = await recognize(body.image_base64) if preset is None and body.image_base64 else None
    _, catalog, history = snapshot()
    guessed = False
    if preset is not None:
        species = catalog.get(preset)
        if not species:
            raise HTTPException(404, "未知预置物种")
        provider, confidence = "preset", 1.0
    elif obs:
        species = match(catalog, obs.name_zh, obs.name_sci) or hidden(
            hidden_id(obs.name_zh, obs.name_sci), obs.name_zh, obs.name_sci, obs.category, len(catalog)+1)
        provider, confidence = "vision-llm", obs.confidence
    else:
        filename = body.filename or body.file_name or (body.image_base64 or "")[:128].split(",")[0]
        species = match(catalog, filename, "", True)
        if not species:
            for keyword, taxon in (("kingfisher", 2599), ("翠鸟", 2599), ("magpie-robin", 204491),
                                   ("bee", 484596), ("蜜蜂", 484596), ("goose", 7009)):
                if keyword in filename.lower():
                    species = BASE[taxon]
                    break
        guessed = species is None
        provider, confidence = "local-fallback", .75 if species else .1
        if not species:
            species = next((e for e in BASE.values() if body.zone in e["zones"]), BASE[204491])
    tid = species["taxon_id"]
    group = history.get(tid, [])
    hint = f"上次遇见它是在 {group[-1]['zone']}（{group[-1]['created_at'][:10]}）" if group else None
    nick, quote, fact = STORIES.get(tid, (
        "小" + species["name_zh"], "谢谢你停下脚步，今天我们也算认识啦。",
        "在武汉，试着去" + "、".join(species["zones"]) + "寻找它的踪迹。" if species["zones"]
        else "保持距离，观察它与周围环境的关系。"))
    reason = (f"武汉累计记录 {species['wuhan_count']} 次 · {species['rarity_label']}"
              if tid in BASE else "武汉精选名录外 · 隐藏图鉴")
    return dict(species, matched=tid in BASE and not guessed, rarity_reason=reason,
                is_shiny_offzone=bool(body.zone and species["zones"] and body.zone not in species["zones"]),
                is_reunion=bool(group), previous_encounters=len(group), last_seen_hint=hint,
                suggested_nickname=nick, poetic_quote=(obs and obs.poetic_quote) or quote,
                fun_fact=(obs and obs.fun_fact) or fact, confidence=confidence, provider=provider)


@app.post("/api/captures")
def save(body: Capture):
    with lock:
        rows, catalog, history = snapshot()
        species = catalog.get(body.taxon_id) or match(catalog, body.name_zh, body.name_sci)
        if not species:
            if not body.name_zh.strip():
                raise HTTPException(422, "请填写物种名称")
            tid = body.taxon_id or hidden_id(body.name_zh, body.name_sci)
            species = hidden(tid, body.name_zh, body.name_sci, body.category, len(catalog)+1)
        row = record(body, species)
        group = history.setdefault(row["taxon_id"], [])
        group.append(row)
        write(rows + [row])
        return dict(ok=True, capture_id=row["id"], is_reunion=len(group)>1,
                    encounter_count=len(group), quests=quests(history))


@app.get("/api/map")
def explore():
    rows, _, _ = snapshot()
    zones = []
    for name, zone in ZONES.items():
        seen = {r["taxon_id"] for r in rows if r["zone"] == name}
        candidates = [e for e in BASE.values() if name in e["zones"]]
        candidates.sort(key=lambda e: e["taxon_id"] not in STORIES)
        featured = [dict(taxon_id=e["taxon_id"], name_zh=e["name_zh"], rarity=e["rarity"],
                         unlocked=e["taxon_id"] in seen) for e in candidates[:8]]
        zones.append(dict(zone, discovered=bool(seen), unlocked_in_zone=sum(f["unlocked"] for f in featured),
                          total_featured=len(featured), featured_species=featured))
    keys = "id taxon_id name_zh nickname rarity lat lng zone created_at note".split()
    return dict(center=[30.52, 114.36], zones=zones, captures=[{k: r[k] for k in keys} for r in rows])
