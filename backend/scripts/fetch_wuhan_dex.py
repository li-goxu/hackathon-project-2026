"""Fetch real Wuhan species (place_id=27985) from iNaturalist public API v1
and build a clean offline-ready Pokédex dataset at backend/data/wuhan_dex.json.
"""
import json
import math
import urllib.request
from pathlib import Path

WUHAN_PLACE_ID = 27985
OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "wuhan_dex.json"

CATEGORY_MAP = {
    "Aves": "鸟类",
    "Plantae": "植物",
    "Insecta": "昆虫",
    "Arachnida": "蛛形",
    "Mammalia": "哺乳",
    "Reptilia": "爬行",
    "Amphibia": "两栖",
    "Fungi": "真菌",
    "Mollusca": "软体",
    "Actinopterygii": "鱼类",
}

WUHAN_ZONES = [
    {"id": "east_lake", "name": "东湖绿道", "lat": 30.553, "lng": 114.412, "radius_m": 2200, "tags": ["Aves", "Plantae", "Amphibia", "Actinopterygii"]},
    {"id": "optics_valley", "name": "光谷大悦城周边", "lat": 30.498, "lng": 114.488, "radius_m": 1600, "tags": ["Aves", "Insecta", "Plantae", "Mammalia"]},
    {"id": "whu", "name": "珞珈山 · 武大", "lat": 30.536, "lng": 114.364, "radius_m": 1500, "tags": ["Plantae", "Aves", "Insecta", "Mammalia"]},
    {"id": "hust", "name": "喻家山 · 华科", "lat": 30.514, "lng": 114.414, "radius_m": 1600, "tags": ["Plantae", "Aves", "Insecta", "Fungi"]},
    {"id": "jiangtan", "name": "汉口江滩", "lat": 30.598, "lng": 114.308, "radius_m": 1800, "tags": ["Aves", "Plantae", "Insecta"]},
    {"id": "botanical", "name": "武汉植物园", "lat": 30.546, "lng": 114.425, "radius_m": 1200, "tags": ["Plantae", "Insecta", "Fungi", "Arachnida"]},
]


def calc_rarity(count: int) -> tuple[str, str]:
    if count >= 80:
        return "N", "邻家老友"
    if count >= 20:
        return "R", "偶遇惊喜"
    if count >= 5:
        return "SR", "城市秘境"
    return "SSR", "旷世奇遇"


def assign_zones(iconic: str, dex_no: int) -> list[str]:
    matched = [z["name"] for z in WUHAN_ZONES if iconic in z["tags"]]
    if not matched:
        matched = ["东湖绿道", "光谷大悦城周边", "武汉植物园"]
    # Pick 2-3 deterministic zones per species so map hotspots feel realistic & rich
    n = min(len(matched), 2 + (dex_no % 2))
    start = dex_no % len(matched)
    picked = []
    for i in range(n):
        picked.append(matched[(start + i) % len(matched)])
    return picked


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "WuhanNatureDex-Hackathon/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    # Fetch Top 110 + SR page + SSR page so N/R/SR/SSR are all genuinely represented!
    url_top = f"https://api.inaturalist.org/v1/observations/species_counts?place_id={WUHAN_PLACE_ID}&locale=zh-CN&per_page=110&page=1"
    url_sr = f"https://api.inaturalist.org/v1/observations/species_counts?place_id={WUHAN_PLACE_ID}&locale=zh-CN&per_page=25&page=15"
    url_ssr = f"https://api.inaturalist.org/v1/observations/species_counts?place_id={WUHAN_PLACE_ID}&locale=zh-CN&per_page=15&page=80"

    data_top = fetch_json(url_top)
    total_city_species = data_top.get("total_results", 5244)
    raw_items = list(data_top.get("results", []))

    for extra_url in (url_sr, url_ssr):
        try:
            raw_items.extend(fetch_json(extra_url).get("results", []))
        except Exception as e:
            print(f"Warn: failed to fetch extra page: {e}")

    seen_ids = set()
    entries = []
    for item in raw_items:
        taxon = item.get("taxon") or {}
        tid = taxon.get("id")
        if not tid or tid in seen_ids:
            continue
        seen_ids.add(tid)

        count = int(item.get("count", 1))
        iconic = taxon.get("iconic_taxon_name") or "Other"
        cat = CATEGORY_MAP.get(iconic, "其他")
        name_sci = taxon.get("name") or "Unknown"
        name_zh = taxon.get("preferred_common_name") or name_sci
        photo = (taxon.get("default_photo") or {}).get("medium_url") or (taxon.get("default_photo") or {}).get("square_url") or ""
        rarity, rarity_label = calc_rarity(count)
        dex_no = len(entries) + 1

        entries.append({
            "dex_no": dex_no,
            "taxon_id": tid,
            "name_zh": name_zh,
            "name_sci": name_sci,
            "iconic_taxon": iconic,
            "category": cat,
            "wuhan_count": count,
            "rarity": rarity,
            "rarity_label": rarity_label,
            "photo_url": photo,
            "zones": assign_zones(iconic, dex_no),
            "wikipedia_url": taxon.get("wikipedia_url") or "",
        })

    payload = {
        "city": "武汉",
        "place_id": WUHAN_PLACE_ID,
        "total_city_species": total_city_species,
        "zones": WUHAN_ZONES,
        "entries": entries,
    }
    OUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    counts_by_rarity = {}
    for e in entries:
        counts_by_rarity[e["rarity"]] = counts_by_rarity.get(e["rarity"], 0) + 1
    print(f"Saved {len(entries)} real Wuhan species (of {total_city_species}) -> {OUT_PATH}")
    print(f"Rarity distribution: {counts_by_rarity}")


if __name__ == "__main__":
    main()
