import asyncio
import json
from pathlib import Path
from time import time

import httpx

DATA = Path(__file__).resolve().parent / "data"
API = "https://api.inaturalist.org/v1"
WUHAN = 27985
CITIES = {
    27985: ("武汉", "Wuhan", 30.52, 114.36),
    6907: ("北京", "Beijing", 39.9042, 116.4074),
    6904: ("上海", "Shanghai", 31.2304, 121.4737),
    27785: ("成都", "Chengdu", 30.5728, 104.0668),
    27892: ("广州", "Guangzhou", 23.1291, 113.2644),
    49250: ("深圳", "Shenzhen", 22.5431, 114.0579),
}
PRESETS = (7009, 128032, 204491, 2599)
RANKS = dict(kingdom="界", phylum="门", **{"class": "纲"}, order="目", family="科", genus="属")
CATEGORIES = dict(Aves="鸟类", Plantae="植物", Insecta="昆虫", Mammalia="哺乳",
                  Reptilia="爬行", Amphibia="两栖", Fungi="真菌")
STATUS = dict(LC="无危", NT="近危", VU="易危", EN="濒危", CR="极危", DD="数据缺乏",
              EW="野外灭绝", EX="灭绝", NE="未评估")


def read(path):
    try:
        return json.loads(path.read_text("utf-8-sig"))
    except (OSError, ValueError):
        return {}


def cache(path, obj):
    try:
        tmp = path.with_suffix(".tmp")
        tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=2), "utf-8")
        tmp.replace(path)
    except OSError:
        pass


async def get(client, route, **params):
    try:
        async with asyncio.timeout(10):
            response = await client.get(f"{API}/{route}", params=params)
            data = response.raise_for_status().json()
            if isinstance(data, dict) and "results" in data:
                return data
    except (httpx.HTTPError, ValueError, TimeoutError):
        pass
    return {}


def taxon_info(t):
    iconic = t.get("iconic_taxon_name") or t.get("iconic_taxon") or "Unknown"
    assessments = t.get("conservation_statuses") or []
    iucn = next((a for a in assessments if "IUCN" in (a.get("authority") or "")), None)
    local_status = ((t.get("conservation_status") or {}).get("status") or "").upper()
    status = ((iucn or {}).get("status") or local_status).upper()
    threatened = {"VU", "EN", "CR", "EW", "EX"}
    return dict(taxon_id=t["id"], name_zh=t.get("preferred_common_name") or t["name"],
                name_sci=t["name"], iconic_taxon=iconic, category=CATEGORIES.get(iconic, "其他"),
                photo_url=((t.get("default_photo") or {}).get("medium_url") or ""),
                wikipedia_url=t.get("wikipedia_url") or "", status=status,
                protected=bool(t.get("threatened") or t.get("protected") or status in threatened
                               or local_status in threatened))


async def fetch(tid, city, iconic):
    async with httpx.AsyncClient(timeout=10) as client:
        async def detail():
            data = await get(client, f"taxa/{tid}", locale="zh-CN")
            if not data.get("results"):
                return {}
            t = data["results"][0]
            taxonomy = [dict(rank=RANKS[a["rank"]], name_zh=a.get("preferred_common_name") or a["name"],
                             name_sci=a["name"]) for a in t.get("ancestors", []) if a["rank"] in RANKS]
            return dict(taxon_info(t), taxonomy=taxonomy, global_observations=t.get("observations_count"),
                        wikipedia_summary=t.get("wikipedia_summary") or "")

        async def curve(interval="month_of_year", **params):
            data = await get(client, "observations/histogram", taxon_id=tid, date_field="observed",
                             interval=interval, **params)
            values = data.get("results", {}).get(interval)
            if not isinstance(values, dict):
                return None
            years = interval == "year"
            keys = range(2016, 2027) if years else range(1, 13)
            return {str(i): values.get(str(i), values.get(f"{i}-01-01", 0)) for i in keys}

        def flowers():
            return dict(flowering=curve(term_id=12, term_value_id=13),
                        fruiting=curve(term_id=12, term_value_id=14))

        jobs = dict(detail=detail(), monthly_global=curve(), monthly_city=curve(place_id=city),
                    yearly_city=curve("year", place_id=city))
        if iconic == "Plantae":
            jobs.update(flowers())
        result = dict(zip(jobs, await asyncio.gather(*jobs.values())))
        if result["detail"].get("iconic_taxon") == "Plantae" and "flowering" not in jobs:
            extra = flowers()
            result.update(zip(extra, await asyncio.gather(*extra.values())))
        return {k: v for k, v in result.items() if v}


CITY = read(DATA / "wuhan_dex.json")
catalogs = {WUHAN: CITY}
snapshots = read(DATA / "wuhan_curves.json")
encyc_path = DATA / "encyc_cache.json"
encyc = read(encyc_path)
extras = {}


async def counts(client, city, q=""):
    params = dict(place_id=city, locale="zh-CN", per_page=15 if q else 100)
    if q:
        params["q"] = q
    data = await get(client, "observations/species_counts", **params)
    entries = [dict(taxon_info(r["taxon"]), city_count=r["count"], zones=[])
               for r in data.get("results", []) if r.get("taxon", {}).get("id")]
    return dict(entries=entries, total_city_species=data.get("total_results", len(entries)))


async def city_data(city):
    if city in catalogs:
        return catalogs[city]
    path = DATA / f"city_cache_{city}.json"
    data = read(path)
    if not data.get("entries"):
        name = CITIES[city][1]
        async with httpx.AsyncClient(timeout=5) as client:
            places = await get(client, "places/autocomplete", q=name)
            place = next((p for p in places.get("results", []) if p["id"] == city), None)
            data = await counts(client, place["id"] if place else city)
            if not data["entries"]:
                return dict(data, offline=True)
            cache(path, data)
    catalogs[city] = data
    return data


async def search(city, q):
    async with httpx.AsyncClient(timeout=5) as client:
        rows = (await counts(client, city, q))["entries"]
    for row in rows:
        extras[city, row["taxon_id"]] = row
    return rows


async def encyclopedia_data(tid, city, iconic):
    key = f"{city}:{tid}"
    saved = encyc.get(key, {})
    fallback = snapshots.get(str(tid), {}).copy()
    if city != WUHAN:
        for k in ("monthly_city", "yearly_city"):
            fallback.pop(k, None)
    if saved.get("version") == 2 and time() - saved.get("updated", 0) < 86400:
        return saved, "cache"
    live = {}
    if tid > 0:
        try:
            async with asyncio.timeout(10):
                live = await fetch(tid, city, iconic)
        except TimeoutError:
            pass
    data = fallback | saved | live
    required = {"detail", "monthly_global", "monthly_city", "yearly_city"}
    if data.get("detail", {}).get("iconic_taxon", iconic) == "Plantae":
        required.update(("flowering", "fruiting"))
    if live:
        data["version"] = 2
        data["updated"] = time() if required <= live.keys() else 0
        encyc[key] = data
        cache(encyc_path, encyc)
    return data, "live" if required <= live.keys() else "partial" if live else "cache" if saved else "offline"
