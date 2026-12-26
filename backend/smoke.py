"""Run with uv run python smoke.py. Never append test captures to the player file."""
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
import main


def check(path, fields, body=None):
    url = "/api/" + path
    r = client.get(url) if body is None else client.post(url, json=body)
    assert r.status_code == 200, r.text[:200]
    data = r.json()
    assert set(fields.split()) <= data.keys()
    print(path, r.status_code)
    return data


with TemporaryDirectory(dir=main.DATA) as tmp, TestClient(main.app) as client:
    main.DB = Path(tmp) / "captures.json"
    main.seed()
    assert check("health", "ok") == {"ok": True}
    dex = check("dex", "city total_city_species dex_size unlocked_count quests entries presets")
    assert (dex["dex_size"], dex["unlocked_count"], len(dex["presets"])) == (150, 3, 4)
    assert {e["rarity"] for e in dex["entries"]} == {"N", "R", "SR", "SSR"}
    assert all(set("unlocked encounter_count nickname last_seen captures".split()) <= e.keys()
               for e in dex["entries"])
    assert [q["done"] for q in dex["quests"]] == [True, True, False]
    assert len(check("dex?category=鸟类&rarity=N&unlocked_only=true", "entries")["entries"]) == 1
    result = check("identify", "matched taxon_id dex_no name_zh name_sci category wuhan_count rarity "
                   "rarity_label rarity_reason is_shiny_offzone is_reunion previous_encounters "
                   "last_seen_hint suggested_nickname poetic_quote fun_fact confidence provider",
                   {"preset_taxon_id": 204491, "zone": "东湖绿道"})
    assert result["is_reunion"] and result["is_shiny_offzone"] and result["previous_encounters"] == 1
    saved = check("captures", "ok capture_id is_reunion encounter_count quests",
                  dict(result, nickname="test", audio_data="data:audio/webm;base64,YQ==",
                       photo_data="data:image/jpeg;base64,YQ=="))
    assert saved["encounter_count"] == 2 and saved["quests"][2]["done"]
    with patch("vision.settings", return_value=("https://example.invalid", "test", "model", "responses")):
        with patch("httpx.AsyncClient.post", side_effect=httpx.ReadTimeout("timeout")):
            assert check("identify", "provider", {"image_base64":"AA==", "filename":"翠鸟.jpg"})["taxon_id"] == 2599
        response = httpx.Response(200, request=httpx.Request("POST", "https://example.invalid"),
            json={"output":[{"content":[{"type":"output_text","text":'{"name_zh":"测试隐藏物种"}'}]}]})
        with patch("httpx.AsyncClient.post", return_value=response):
            hidden = check("identify", "rarity provider", {"image_base64":"AA=="})
            assert hidden["provider"] == "vision-llm" and hidden["rarity"] == "SSR"
            check("captures", "ok", hidden)
    after = check("dex", "entries")
    assert after["dex_size"] == 151 and after["entries"][0]["captures"][0]["audio_data"]
    world = check("map", "center zones captures")
    assert len(world["zones"]) == 6 and len(world["captures"]) == 5
    assert all(z["total_featured"] == len(z["featured_species"]) == 8 for z in world["zones"])
    assert sum(z["discovered"] for z in world["zones"]) == 2
    assert client.get("/api/health", headers={"Origin":"https://example.org"}).headers["access-control-allow-origin"] == "*"
