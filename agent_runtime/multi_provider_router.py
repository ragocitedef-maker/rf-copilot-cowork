"""
Motor Multi-Proveedor Unificado (SDK compatible con OpenAI) + Cargador de Skills Progresivas
Soporta por .env: Ollama (local $0) -> Groq -> OpenRouter -> Hugging Face con fallback automático.
"""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from openai import OpenAI

ORCHESTRATOR_API_VERSION = "2.1.0"
REQUIRED_SKILL_MAJOR = 2


def _parse_skill_version(skill_md: str) -> str | None:
    for line in skill_md.splitlines()[:20]:
        stripped = line.strip()
        if stripped.startswith("version:"):
            return stripped.split(":", 1)[1].strip().strip('"\'')
    return None


def _is_skill_version_compatible(version: str | None) -> bool:
    if not version:
        return False
    parts = version.split(".")
    if len(parts) < 3 or not all(p.isdigit() for p in parts[:3]):
        return False
    return int(parts[0]) == REQUIRED_SKILL_MAJOR


def _validate_provider_tls(base_url: str, provider_name: str) -> None:
    parsed = urlparse(base_url)
    host = (parsed.hostname or "").lower()
    is_loopback = host in ("localhost", "127.0.0.1", "::1")
    if parsed.scheme != "https" and not is_loopback and os.getenv("ALLOW_INSECURE_REMOTE_HTTP", "false").lower() != "true":
        raise ValueError(
            f"TLS obligatorio para proveedor remoto '{provider_name}' ({base_url}); solo se permite HTTP en loopback local."
        )


@dataclass
class ProviderEndpoint:
    name: str
    base_url: str
    api_key: str
    router_model: str
    exec_model: str


def build_provider_chain() -> list[ProviderEndpoint]:
    catalog: dict[str, ProviderEndpoint] = {
        "ollama": ProviderEndpoint(
            name="ollama",
            base_url=os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1"),
            api_key=os.getenv("OLLAMA_API_KEY", "ollama"),
            router_model=os.getenv("OLLAMA_ROUTER_MODEL", "rf-copilot-qwen2.5-3b-router"),
            exec_model=os.getenv("OLLAMA_EXEC_MODEL", "rf-copilot-qwen2.5-3b-exec"),
        ),
        "groq": ProviderEndpoint(
            name="groq",
            base_url=os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1"),
            api_key=os.getenv("GROQ_API_KEY", ""),
            router_model=os.getenv("GROQ_ROUTER_MODEL", "llama-3.1-8b-instant"),
            exec_model=os.getenv("GROQ_EXEC_MODEL", "llama-3.3-70b-versatile"),
        ),
        "openrouter": ProviderEndpoint(
            name="openrouter",
            base_url=os.getenv("OPENROUTER_BASE_URL", "https://openrouter.ai/api/v1"),
            api_key=os.getenv("OPENROUTER_API_KEY", ""),
            router_model=os.getenv("OPENROUTER_EXEC_MODEL", "qwen/qwen-2.5-72b-instruct"),
            exec_model=os.getenv("OPENROUTER_EXEC_MODEL", "qwen/qwen-2.5-72b-instruct"),
        ),
        "huggingface": ProviderEndpoint(
            name="huggingface",
            base_url=os.getenv("HF_BASE_URL", "https://router.huggingface.co/v1"),
            api_key=os.getenv("HF_TOKEN", ""),
            router_model=os.getenv("HF_EXEC_MODEL", "Qwen/Qwen2.5-7B-Instruct"),
            exec_model=os.getenv("HF_EXEC_MODEL", "Qwen/Qwen2.5-7B-Instruct"),
        ),
    }
    chain_raw = os.getenv(
        "FALLBACK_CHAIN",
        os.getenv("PROVIDER_FALLBACK_ORDER", "ollama,groq,openrouter,huggingface"),
    )
    primary = os.getenv("LLM_PROVIDER", "").strip().lower()
    parsed = [p.strip().lower() for p in chain_raw.split(",") if p.strip()]
    order = [primary, *[p for p in parsed if p != primary]] if primary else parsed
    return [catalog[p] for p in order if p in catalog]


def load_progressive_skill(selected_ids: list[str], human_intent: str) -> tuple[str, str]:
    """Carga únicamente la SKILL.md pertinente según selección contextual del operador."""
    intent_lc = human_intent.lower()
    if any("adf4360" in s.lower() for s in selected_ids) or any(
        k in intent_lc for k in ("pll", "spi", "2450", "f_lo", "latch")
    ):
        skill_id = "spi-pll-config"
    elif any(c in s.lower() for s in selected_ids for c in ("ad9761", "ad8349")) or any(
        k in intent_lc for k in ("iq", "evm", "fuga", "16-qam", "qpsk", "offset")
    ):
        skill_id = "iq-constellation-diag"
    else:
        skill_id = "vhdl-timing-verify"

    skill_path = Path("skills") / skill_id / "SKILL.md"
    skill_md = skill_path.read_text(encoding="utf-8")
    skill_version = _parse_skill_version(skill_md)
    if not _is_skill_version_compatible(skill_version):
        raise ValueError(
            f"Skill '{skill_id}' versión '{skill_version}' incompatible con orquestador {ORCHESTRATOR_API_VERSION} (requiere ^{REQUIRED_SKILL_MAJOR}.0.0)."
        )
    return skill_id, skill_md


def build_cowork_messages(
    selected_ids: list[str],
    human_intent: str,
    constraints: dict[str, Any] | None = None,
) -> tuple[str, list[dict[str, str]]]:
    """Compone mensajes progresivos inyectando AGENT_BOOTSTRAP.md + la SKILL.md elegida."""
    skill_id, skill_md = load_progressive_skill(selected_ids, human_intent)
    bootstrap_path = Path("AGENT_BOOTSTRAP.md")
    bootstrap_md = bootstrap_path.read_text(encoding="utf-8") if bootstrap_path.exists() else ""
    system_prompt = (
        f"{bootstrap_md}\n---\nSKILL ACTIVA ({skill_id}):\n{skill_md}\n---\n"
        'Responde exclusivamente JSON: {"validated_skill":"<id>","summary":"<resumen breve>"}'
    )
    user_payload = json.dumps(
        {"selected_ids": selected_ids, "human_intent": human_intent, "constraints": constraints or {}},
        ensure_ascii=False,
    )
    return skill_id, [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_payload},
    ]


def _extract_json_payload(raw_text: str) -> dict[str, Any]:
    cleaned = raw_text.strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end > start:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def invoke_with_fallback(
    messages: list[dict[str, str]],
    role: str = "exec",
    timeout_s: float = 12.0,
) -> dict[str, Any]:
    """Invoca usando SDK OpenAI estándar con reintento sin response_format y fallback automático."""
    attempts: list[dict[str, str]] = []
    for endpoint in build_provider_chain():
        if endpoint.name != "ollama" and (
            not endpoint.api_key or endpoint.api_key.startswith("MY_")
        ):
            attempts.append({"provider": endpoint.name, "status": "skipped_missing_key"})
            continue
        _validate_provider_tls(endpoint.base_url, endpoint.name)
        model = endpoint.router_model if role == "router" else endpoint.exec_model
        client = OpenAI(base_url=endpoint.base_url, api_key=endpoint.api_key, timeout=timeout_s)
        for use_json_mode in (True, False):
            try:
                kwargs: dict[str, Any] = {
                    "model": model,
                    "messages": messages,
                    "temperature": 0.1,
                }
                if use_json_mode:
                    kwargs["response_format"] = {"type": "json_object"}
                resp = client.chat.completions.create(**kwargs)
                content = resp.choices[0].message.content or "{}"
                return {
                    "provider": endpoint.name,
                    "model": model,
                    "output": _extract_json_payload(content),
                    "attempts": attempts,
                }
            except Exception as exc:
                err_name = type(exc).__name__
                if use_json_mode and ("BadRequest" in err_name or "400" in str(exc)):
                    continue
                attempts.append({"provider": endpoint.name, "status": f"fallback:{err_name}"})
                break

    raise RuntimeError(f"Todos los proveedores fallaron: {json.dumps(attempts)}")
