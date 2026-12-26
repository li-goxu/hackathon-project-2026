import asyncio
import json
import os
import tomllib
from pathlib import Path

import httpx
from pydantic import BaseModel, Field


class Observation(BaseModel):
    name_zh: str = Field(min_length=1)
    name_sci: str = ""
    category: str = "其他"
    poetic_quote: str = ""
    fun_fact: str = ""
    confidence: float = Field(default=0.8, ge=0, le=1)


def _provider_candidates():
    url = os.getenv("LLM_BASE_URL")
    key = os.getenv("LLM_API_KEY")
    if url and key:
        return [(url.rstrip("/"), key, os.getenv("LLM_MODEL") or "gpt-4o-mini", None)]

    candidates = []
    path = Path.home() / ".codex/config.toml"
    if path.exists():
        config = tomllib.loads(path.read_text("utf-8-sig"))
        providers = config.get("model_providers", {})
        active = config.get("model_provider")
        model = os.getenv("LLM_MODEL") or config.get("model") or "gpt-4o-mini"
        seen = set()
        for name in (active, "OpenAI", "openai", "relaycore"):
            if not name or name in seen or name not in providers:
                continue
            seen.add(name)
            p = providers[name]
            p_url = p.get("base_url")
            p_key = (os.getenv(p.get("env_key") or "OPENAI_API_KEY")
                     or p.get("experimental_bearer_token") or p.get("api_key"))
            if p_url and p_key:
                candidates.append((p_url.rstrip("/"), p_key, model, p.get("wire_api")))
    if not candidates and os.getenv("OPENAI_API_KEY"):
        candidates.append(("https://api.openai.com/v1", os.getenv("OPENAI_API_KEY"), os.getenv("LLM_MODEL") or "gpt-4o-mini", None))
    return candidates


async def recognize(image):
    candidates = _provider_candidates()
    if not candidates:
        return None
    if not image.startswith("data:image/"):
        image = "data:image/jpeg;base64," + image
    prompt = ("识别图中主要动植物。只返回 JSON 对象，字段 name_zh 中文标准名、"
              "name_sci 拉丁学名、category 鸟类/植物/昆虫/两栖/哺乳/爬行/真菌/其他、"
              "poetic_quote 一句温暖的第一人称寄语、fun_fact 一句生态知识、"
              "confidence 0到1。无法识别返回空对象。")

    for url, key, model, wire in candidates:
        try:
            async with asyncio.timeout(15):
                routes = ["chat/completions", "responses"]
                if wire == "responses":
                    routes.reverse()
                async with httpx.AsyncClient(timeout=15) as client:
                    for route in routes:
                        chat = route == "chat/completions"
                        content = [
                            {"type": "text" if chat else "input_text", "text": prompt},
                            {"type": "image_url" if chat else "input_image",
                             "image_url": {"url": image} if chat else image},
                        ]
                        payload = {"model": model, "messages" if chat else "input":
                                   [{"role": "user", "content": content}]}
                        response = await client.post(f"{url}/{route}", json=payload,
                                                     headers={"Authorization": f"Bearer {key}"})
                        if response.status_code in (400, 404, 405, 422):
                            continue
                        data = response.raise_for_status().json()
                        if chat:
                            raw = data["choices"][0]["message"]["content"]
                        else:
                            raw = next(part["text"] for item in data["output"]
                                       for part in item.get("content", []) if part.get("type") == "output_text")
                        return Observation.model_validate(json.loads(raw[raw.index("{"):raw.rindex("}") + 1]))
        except Exception:
            continue
    return None
