"""Run with uv run python smoke.py. Keep the player's journal intact."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient
import main
import inat


def call(path, body=None, method=None):
    r = client.request(method or ("POST" if body else "GET"), "/api/" + path, json=body)
    assert r.status_code == 200, r.text[:300]
    print(r.request.method, path, r.status_code)
    return r.json()


with TemporaryDirectory(dir=main.DATA) as tmp, TestClient(main.app) as client:
    main.DB = Path(tmp) / "captures.json"
    main.seed()
    assert call("health") == {"ok": True}
    cities = call("cities")
    assert [c["name"] for c in cities] == ["武汉", "北京", "上海", "成都", "广州", "深圳"]
    dex = call("dex")
    assert (dex["dex_size"], dex["unlocked_count"]) == (150, 3)
    assert [e["taxon_id"] for e in dex["presets"]] == [7009, 128032, 204491, 2599]
    total = sum(e["city_count"] for e in dex["entries"])
    for rank, e in enumerate(dex["entries"], 1):
        assert e["rank"] == rank and e["freq_pct"] == round(e["city_count"] * 100 / total, 2)
        assert e["rarity"] == ("SSR" if e.get("protected") or e["city_count"] <= 6 or rank > 135
                               else "N" if rank <= 25 else "R" if rank <= 90 else "SR")
    assert len(call("dex?category=鸟类&rarity=N&unlocked_only=true")["entries"]) == 1
    for tid, mode in [(128032, "plant"), (204491, "bird")]:
        info = call(f"species/{tid}/encyclopedia?city_id=27985")
        t = info["timeline"]
        print(info["source"], t["month_labels"]["4"], t["month_labels"]["6"])
        assert len(info["taxonomy"]) == 6 and len(info["identification_tips"]) == 3
        assert t["mode_hint"] == mode and list(t["yearly_city"]) == list(map(str, range(2016, 2027)))
        assert all(len(t[k]) == 12 and all(t[k]) for k in ("monthly_global","monthly_city","month_labels"))
        assert sum(t["monthly_city"].values()) > 0
        if mode == "plant":
            assert all(len(v) == 12 and max(v.values()) > 0 for v in t["phenology"].values())
            assert "盛花" in t["month_labels"]["4"] and "盛果" in t["month_labels"]["6"]
        else:
            assert t["migration"] == "四季留居"
    result = call("identify", {"preset_taxon_id": 128032, "place_label": "东湖"})
    assert result["auto_unlocked"] and not result["is_reunion"] and result["encounter_count"] == 1
    assert all(result[k] for k in "summary identification_tips gentle_reminder poetic_quote rarity rank freq_pct rarity_reason".split())
    cid = result["capture_id"]
    changes = dict(name_zh="构树", nickname="小橙球", note="湖边", audio_data="data:audio/webm;base64,YQ==", place_label="绿道")
    assert call("captures/" + cid, changes, "PATCH")["ok"]
    assert call("captures", dict(capture_id=cid, note="湖边"))["encounter_count"] == 1
    row = call("species/128032/encyclopedia")["user_captures"][0]
    assert row["id"] == cid and changes.items() <= row.items()
    assert call("dex?unlocked_only=true")["unlocked_count"] == 4
    again = call("identify", {"preset_taxon_id": 128032})
    assert again["is_reunion"] and again["encounter_count"] == 2
    with patch("vision._provider_candidates", return_value=[("https://example.invalid","test","model",None)]), patch(
            "httpx.AsyncClient.post", side_effect=httpx.ReadTimeout("offline")):
        assert call("identify", {"image_base64":"AA==", "filename":"翠鸟.jpg"})["taxon_id"] == 2599
    assert len(call("map")["captures"]) == 6
    with patch("vision._provider_candidates", return_value=[("https://example.invalid","test","model","responses")]):
        response = httpx.Response(200, request=httpx.Request("POST", "https://example.invalid"),
            json={"output":[{"content":[{"type":"output_text","text":'{"name_zh":"测试隐藏物种"}'}]}]})
        with patch("httpx.AsyncClient.post", return_value=response):
            hidden = call("identify", {"image_base64":"AA=="})
            assert hidden["provider"] == "vision-llm" and hidden["rarity"] == "SSR"
            assert call("dex?unlocked_only=true")["unlocked_count"] == 5
    with patch.dict(inat.encyc, clear=True), patch("httpx.AsyncClient.get", side_effect=httpx.ConnectError("offline")):
        for tid in inat.PRESETS:
            offline = call(f"species/{tid}/encyclopedia")
            assert offline["source"] == "offline" and len(offline["taxonomy"]) == 6
            assert "LC" in offline["conservation_status"]
            assert sum(offline["timeline"]["monthly_city"].values()) > 0
            if tid == 7009:
                assert offline["timeline"]["migration"] == "冬候鸟"
        assert any(e["name_zh"] == "夜鹭" for e in call("dex?q=鹭")["entries"])
        with patch.object(inat, "DATA", Path(tmp)), patch.dict(inat.catalogs, clear=True):
            other = call("dex?city_id=6907")
            assert other["offline"] and not other["entries"] and other["city"] == "北京"
            assert not call("identify", {"city_id": 6907, "preset_taxon_id": 128032})["is_reunion"]
            assert call("dex?city_id=6907")["unlocked_count"] == 1
    assert client.get("/api/health", headers={"Origin":"https://example.org"}).headers["access-control-allow-origin"] == "*"
    print("OK")
