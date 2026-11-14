"""Optional LLM generation (Gemini or any OpenAI-compatible endpoint).

Exhibit never *needs* an LLM: the default extractive composer quotes sources
verbatim. When a key is configured, the LLM writes a fluent answer and Exhibit
then fact-checks every sentence against the exhibits it cites.

Only the standard library is used so there are no SDK dependencies.
"""

from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

SYSTEM_PROMPT = """You answer questions strictly from the provided exhibits.
Rules:
- Every sentence MUST end with one or more exhibit citations like [A] or [A][C].
- Use only facts stated in the exhibits. Copy numbers exactly.
- If exhibits disagree, say so and cite both.
- If the exhibits do not contain the answer, reply exactly: INSUFFICIENT_EVIDENCE
- At most 4 sentences. No preamble."""


class LLMError(RuntimeError):
    pass


def configured_provider() -> str | None:
    forced = os.getenv("EXHIBIT_LLM", "").lower()
    if forced in ("off", "none", "0"):
        return None
    if forced == "gemini" or (not forced and os.getenv("GEMINI_API_KEY")):
        return "gemini" if os.getenv("GEMINI_API_KEY") else None
    if forced == "openai" or (not forced and os.getenv("OPENAI_API_KEY")):
        return "openai" if os.getenv("OPENAI_API_KEY") else None
    return None


def _post(url: str, payload: dict, headers: dict[str, str], timeout: float = 30.0) -> dict:
    req = urllib.request.Request(
        url, data=json.dumps(payload).encode("utf-8"), headers={"Content-Type": "application/json", **headers}
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:  # noqa: S310 - fixed https endpoints
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        raise LLMError(f"LLM HTTP {exc.code}: {exc.read().decode('utf-8', 'replace')[:300]}") from exc
    except (urllib.error.URLError, TimeoutError) as exc:
        raise LLMError(f"LLM request failed: {exc}") from exc


def generate(user_prompt: str) -> tuple[str, str]:
    """Return ``(text, model_name)``. Raises ``LLMError`` on failure."""
    provider = configured_provider()
    if provider == "gemini":
        model = os.getenv("EXHIBIT_LLM_MODEL", "gemini-2.5-flash")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        data = _post(
            url,
            {
                "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": {"temperature": 0.1, "maxOutputTokens": 400},
            },
            {"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
        )
        try:
            text = "".join(p.get("text", "") for p in data["candidates"][0]["content"]["parts"])
        except (KeyError, IndexError) as exc:
            raise LLMError(f"Unexpected Gemini response: {str(data)[:200]}") from exc
        return text.strip(), model
    if provider == "openai":
        model = os.getenv("EXHIBIT_LLM_MODEL", "gpt-4o-mini")
        base = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
        data = _post(
            f"{base}/chat/completions",
            {
                "model": model,
                "temperature": 0.1,
                "max_tokens": 400,
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": user_prompt},
                ],
            },
            {"Authorization": f"Bearer {os.environ['OPENAI_API_KEY']}"},
        )
        try:
            return data["choices"][0]["message"]["content"].strip(), model
        except (KeyError, IndexError) as exc:
            raise LLMError(f"Unexpected OpenAI response: {str(data)[:200]}") from exc
    raise LLMError("No LLM provider configured (set GEMINI_API_KEY or OPENAI_API_KEY)")
