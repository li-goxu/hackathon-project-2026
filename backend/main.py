import asyncio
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

import inat
from inat import CITY, CITIES, WUHAN, PRESETS
from guide import guide, timeline
from vision import recognize

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")
DATA = ROOT / "data"
DB = DATA / "captures.json"
ZONES = {z["name"]: z for z in CITY["zones"]}
BASE = {e["taxon_id"]: e for e in CITY["entries"]}
ASSESSMENTS = inat.read(DATA / "wuhan_status.json")
for entry in BASE.values():
    if entry["wuhan_count"] <= 6:
        entry.update(rarity="SSR", rarity_label="旷世奇遇")

STORIES = {
    128032: ("橙色小灯", "我把夏天藏进了一颗颗橙红的小球。", "构树的叶片形状多变。"),
    204491: ("小翘尾", "我把尾巴一翘，向路过的你道声早。", "鹊鸲常在枝头翘起尾巴，也会跳到地面寻找昆虫。"),
    2599: ("湖边蓝宝石", "我掠过水面，把一抹蓝留给你。", "普通翠鸟常停在水边枝头，瞄准小鱼后俯冲入水。"),
    7009: ("北方来信", "飞过好远的路，终于在湖边见到你。", "豆雁是候鸟，越冬时常结群在湿地附近觅食。"),
    484596: ("裁叶师", "借一小片叶子，给孩子缝个摇篮。", "切叶蜂会裁下叶片，带回巢中筑造育幼室。"),
}
app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
lock = Lock()


class Location(BaseModel):
    city_id: int = WUHAN
    place_label: str = ""
    zone: str = ""
    lat: float | None = None
    lng: float | None = None


class Identify(Location):
    preset_taxon_id: int | None = None
    image_base64: str | None = None
    filename: str = ""
    file_name: str = ""


class Journal(BaseModel):
    name_zh: str | None = None
    nickname: str | None = None
    note: str | None = None
    audio_data: str | None = None
    place_label: str | None = None


class Capture(Location):
    capture_id: str | None = None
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
    row.pop("capture_id")
    row["iconic_taxon"] = species["iconic_taxon"]
    row["photo_url"] = species.get("photo_url", "")
    row["zone"] = body.zone or body.place_label or CITIES[body.city_id][0]
    row["place_label"] = body.place_label or row["zone"]
    for axis, default in zip(("lat", "lng"), CITIES[body.city_id][2:]):
        if row[axis] is None:
            row[axis] = ZONES.get(body.zone, {}).get(axis, default) if body.city_id == WUHAN else default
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


LABELS = dict(N="邻家老友", R="偶遇惊喜", SR="城市秘境", SSR="旷世奇遇")


async def city_catalog(city):
    if city not in CITIES:
        raise HTTPException(404, "未知城市")
    data = await inat.city_data(city)
    entries = sorted(data["entries"], key=lambda e: -e.get("city_count", e.get("wuhan_count", 0)))
    total = sum(e.get("city_count", e.get("wuhan_count", 0)) for e in entries)
    cat = dict(city_id=city, city=CITIES[city][0], lat=CITIES[city][2], lng=CITIES[city][3],
               total_city_species=data["total_city_species"], offline=data.get("offline", False))
    catalog = {}
    for rank, e in enumerate(entries, 1):
        tid = e["taxon_id"]
        count = e.get("city_count", e.get("wuhan_count", 0))
        detail = inat.encyc.get(f"{city}:{tid}", {}).get("detail", {})
        assessment = ASSESSMENTS.get(str(tid), {})
        catalog[tid] = grade(dict(e, city_count=count, dex_no=rank,
                                  status=detail.get("status") or e.get("status") or assessment.get("status", ""),
                                  protected=bool(e.get("protected") or detail.get("protected") or assessment.get("protected"))),
                             cat, rank, total)
    return cat, catalog


def grade(e, cat, rank=None, total=0):
    count = e.get("city_count", 0)
    protected = e.get("protected") or e.get("threatened") or e.get("status") in {"VU", "EN", "CR", "EW"}
    # The API returns a truncated top list, so use the spec's absolute rank bands.
    code = "SSR"
    if rank and count > 6 and not protected:
        code = "N" if rank <= 25 else "R" if rank <= 90 else "SR" if rank <= 135 else "SSR"
    reason = f"{cat['city']}累计目击 {count} 次（全城 {cat['total_city_species']:,} 种排第 {rank} 名）" if rank else (
        f"{cat['city']}精选名录外 · 隐藏物种" + (f" · 累计目击 {count} 次" if count else ""))
    if protected:
        reason += " · 重点保护或受威胁物种"
    return dict(e, city_count=count, rank=rank, freq_pct=round(count * 100 / total, 2) if total else 0,
                rarity=code, rarity_label=LABELS[code], rarity_reason=reason)


def outside(cat, tid, number, row=None):
    source = inat.extras.get((cat["city_id"], tid)) or BASE.get(tid) or row
    if not source:
        return None
    e = hidden(tid, source["name_zh"], source["name_sci"], source["category"], number,
               source.get("photo_url") or source.get("photo_data"))
    e.update(iconic_taxon=source.get("iconic_taxon", "Unknown"), city_count=source.get("city_count", 0),
             protected=source.get("protected", False), wikipedia_url=source.get("wikipedia_url", ""))
    return grade(e, cat)


def snapshot(cat, base):
    rows = json.loads(DB.read_text("utf-8"))
    catalog = base.copy()
    history = {}
    for row in rows:
        if row.get("city_id", WUHAN) != cat["city_id"]:
            continue
        tid = row["taxon_id"]
        if tid not in catalog:
            catalog[tid] = outside(cat, tid, len(catalog) + 1, row)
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


@app.get("/api/cities")
def cities():
    return [dict(place_id=i, name=name, lat=lat, lng=lng) for i, (name, _, lat, lng) in CITIES.items()]


@app.get("/api/dex")
async def dex(city_id: int = WUHAN, q: str = "", category: str = "", rarity: str = "", unlocked_only: bool = False):
    cat, base = await city_catalog(city_id)
    _, catalog, history = snapshot(cat, base)
    query = q.strip().casefold()
    selected = {tid: e for tid, e in catalog.items() if not query or
                any(query in e[k].casefold() for k in ("name_zh", "name_sci"))}
    if query and len(selected) < 5:
        for item in await inat.search(city_id, q.strip()):
            tid = item["taxon_id"]
            selected[tid] = catalog.get(tid) or outside(cat, tid, len(catalog) + len(selected) + 1)

    def enrich(e):
        group = history.get(e["taxon_id"], [])
        nick = next((r["nickname"] for r in reversed(group) if r.get("nickname")), None)
        return dict(e, unlocked=bool(group), encounter_count=len(group), nickname=nick,
                    last_seen=group[-1]["created_at"] if group else None, captures=group[::-1])

    entries = []
    for tid, e in selected.items():
        kind = e["category"]
        if category == "其他":
            if kind in ("鸟类", "植物", "昆虫"):
                continue
        elif category not in ("", "全部", kind):
            continue
        if rarity in ("", "全部", e["rarity"]) and (not unlocked_only or tid in history):
            entries.append(enrich(e))
    presets = [enrich(catalog.get(t) or outside(cat, t, len(catalog)+i)) for i,t in enumerate(PRESETS, 1)]
    return dict(cat, dex_size=len(catalog), unlocked_count=len(history), quests=quests(history),
                entries=entries, presets=presets)


@app.get("/api/species/{taxon_id}/encyclopedia")
async def encyclopedia(taxon_id: int, city_id: int = WUHAN):
    if city_id not in CITIES:
        raise HTTPException(404, "未知城市")
    known = BASE.get(taxon_id) or inat.extras.get((city_id, taxon_id))
    if not known:
        known = next((e for e in inat.catalogs.get(city_id, {}).get("entries", [])
                      if e["taxon_id"] == taxon_id), {})
    (cat, base), (data, source) = await asyncio.gather(
        city_catalog(city_id), inat.encyclopedia_data(taxon_id, city_id, known.get("iconic_taxon")))
    rows, catalog, _ = snapshot(cat, base)
    e = catalog.get(taxon_id) or outside(cat, taxon_id, len(catalog)+1)
    detail = data.get("detail", {})
    if not e:
        if not detail:
            raise HTTPException(404, "暂未找到该物种")
        e = outside(cat, taxon_id, len(catalog)+1, detail)
    if detail.get("protected"):
        e = grade(dict(e, protected=True), cat, e["rank"], sum(r["city_count"] for r in base.values()))
    info = detail | e
    for key in ("wikipedia_url", "photo_url", "iconic_taxon", "category"):
        info[key] = detail.get(key) or e.get(key) or ""
    status = detail.get("status") or e.get("status")
    return dict(info, **guide(info), city=cat["city"], city_id=city_id, source=source,
                taxonomy=detail.get("taxonomy", []), global_observations=detail.get("global_observations", 0),
                conservation_status=f"{inat.STATUS.get(status, status)} ({status})" if status else "暂无评估数据",
                timeline=timeline(info["iconic_taxon"], data),
                heatmap_base_url=inat.API + "/colored_heatmap/{z}/{x}/{y}.png?taxon_id=" + str(taxon_id),
                inaturalist_url=f"https://www.inaturalist.org/taxa/{taxon_id}",
                user_captures=[r for r in reversed(rows) if r["taxon_id"] == taxon_id])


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
    cat, base = await city_catalog(body.city_id)
    _, catalog, _ = snapshot(cat, base)
    guessed = False
    if preset is not None:
        species = catalog.get(preset) or outside(cat, preset, len(catalog)+1)
        if not species:
            raise HTTPException(404, "未知预置物种")
        provider, confidence = "preset", 1.0
    elif obs:
        species = match(catalog, obs.name_zh, obs.name_sci) or match(BASE, obs.name_zh, obs.name_sci) or hidden(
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
    species = catalog.get(tid) or outside(cat, tid, len(catalog)+1, species)
    nick, quote, fact = STORIES.get(tid, (
        "小" + species["name_zh"], "谢谢你停下脚步，今天我们也算认识啦。", guide(species)["summary"]))
    quote = (obs and obs.poetic_quote) or quote
    fact = (obs and obs.fun_fact) or fact
    capture = Capture(**body.model_dump(), photo_data=body.image_base64, poetic_quote=quote, fun_fact=fact)
    saved = persist(capture, cat, base, species)
    return dict(species, **saved, **guide(species), city_id=body.city_id, auto_unlocked=True,
                matched=tid in base and not guessed,
                is_shiny_offzone=bool(body.zone and species["zones"] and body.zone not in species["zones"]),
                suggested_nickname=nick, poetic_quote=quote, fun_fact=fact,
                confidence=confidence, provider=provider)


def persist(body, cat, base, species=None):
    with lock:
        rows, catalog, history = snapshot(cat, base)
        species = species or catalog.get(body.taxon_id) or match(catalog, body.name_zh, body.name_sci)
        if not species:
            if not body.name_zh.strip():
                raise HTTPException(422, "请填写物种名称")
            tid = body.taxon_id or hidden_id(body.name_zh, body.name_sci)
            species = hidden(tid, body.name_zh, body.name_sci, body.category, len(catalog)+1)
        row = record(body, species)
        group = history.setdefault(row["taxon_id"], [])
        hint = f"上次遇见它是在 {group[-1]['zone']}（{group[-1]['created_at'][:10]}）" if group else None
        group.append(row)
        write(rows + [row])
        return dict(ok=True, capture_id=row["id"], is_reunion=len(group)>1, last_seen_hint=hint,
                    previous_encounters=len(group)-1, encounter_count=len(group), quests=quests(history))


@app.patch("/api/captures/{capture_id}")
def update_capture(capture_id: str, body: Journal):
    with lock:
        rows = json.loads(DB.read_text("utf-8"))
        row = next((r for r in rows if r["id"] == capture_id), None)
        if not row:
            raise HTTPException(404, "未找到捕捉记录")
        changes = body.model_dump(exclude_unset=True)
        if "name_zh" in changes and not (changes["name_zh"] or "").strip():
            raise HTTPException(422, "物种名称不能为空")
        row.update(changes)
        if "place_label" in changes:
            row["zone"] = row["place_label"] or ""
        write(rows)
        history = {}
        for r in rows:
            if r.get("city_id", WUHAN) == row.get("city_id", WUHAN):
                history.setdefault(r["taxon_id"], []).append(r)
        count = len(history[row["taxon_id"]])
        return dict(ok=True, capture_id=capture_id, capture=row, encounter_count=count,
                    is_reunion=count > 1, quests=quests(history))


@app.post("/api/captures")
async def save(body: Capture):
    if body.capture_id:
        return update_capture(body.capture_id, Journal(**body.model_dump(exclude_unset=True)))
    cat, base = await city_catalog(body.city_id)
    return persist(body, cat, base)


@app.get("/api/map")
def explore():
    rows = [r for r in json.loads(DB.read_text("utf-8")) if r.get("city_id", WUHAN) == WUHAN]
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
