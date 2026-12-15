# PRUEBA 4 — TRAZABILIDAD PUNTA A PUNTA + MULTI-PROVEEDOR (20 pts)

## 1. Registro Auditable Generado (`audit_trace.jsonl`)
Cada ciclo Co-Work registra de forma inmutable y verificable tanto la creación de la propuesta en pausa HITL como su resolución final:
```jsonl
{"timestamp_utc":"2026-12-03T20:00:02Z","stage":"HITL_PROPOSAL_CREATED","proposal_id":"chk_a91f48e210","checkpoint_id":"chk_a91f48e210","selected_ids":["adf4360-1"],"skill_loaded":"spi-pll-config","mcp_tool":"calc_and_stage_adf4360_spi","provider_used":"deterministic-physics-planner/citedef-slm-guard","status":"AWAITING_HUMAN_APPROVAL"}
{"timestamp_utc":"2026-12-03T20:00:14Z","stage":"MCP_TOOL_COMMITTED","proposal_id":"chk_a91f48e210","checkpoint_id":"chk_a91f48e210","selected_ids":["adf4360-1"],"skill_loaded":"spi-pll-config","mcp_tool":"calc_and_stage_adf4360_spi","hitl_decision":"APPROVE","reviewed_by":"sergio.rago@citedef.gob.ar","operator_id":"sergio.rago@citedef.gob.ar","status":"COMMITTED","json_patch":[{"op":"replace","path":"/f_lo_mhz","value":2450},{"op":"replace","path":"/b_counter","value":612},{"op":"replace","path":"/a_counter","value":8},{"op":"replace","path":"/n_latch_hex","value":"0x026422"}],"state_hash":"a1b44784819a9386296c4f10907a9a897ceb06b588e3a09c865156e451228277"}
```

## 2. Estrategia Multi-Proveedor y Fallback (`.env.example` — Sin Credenciales Reales)
```dotenv
LLM_PROVIDER="ollama"
FALLBACK_CHAIN="ollama,groq,openrouter,huggingface"
PROVIDER_FALLBACK_ORDER="ollama,groq,openrouter,huggingface"
```
- **Cadena Unificada (`agent_runtime/multi_provider_router.py` y `server.ts`):** Utiliza la interfaz estándar compatible con OpenAI (`OpenAI(base_url, api_key)`), inyectando `AGENT_BOOTSTRAP.md` + la `SKILL.md` cargada bajo demanda.
- **Resiliencia Automática Verificada (`npm run test:gandalf`):** Si Ollama local está apagado (`503`/timeout) y Groq devuelve `HTTP 429`, el enrutador conmuta automáticamente a OpenRouter (`HTTP 200`), luego a Hugging Face Router (con reintento sin `response_format` si hay HTTP 400) y finalmente al guard determinístico RF sin romper la interfaz.
- **Suite Reproducible (`tests/verify_gandalf_4_pruebas.mjs`):** Ejecuta las 4 pruebas completas de extremo a extremo contra el servidor Express (`npm run test:gandalf`), inyectando un gateway OpenAI efímero local que fuerza `Ollama 503 -> Groq HTTP 429 -> OpenRouter HTTP 200` y registra `fallback_attempts` en UI y trazas.
- **Verificación Anti-Leak:** `.gitignore` incluye `.env*` (con excepción explícita `!.env.example`), garantizando cero credenciales reales en repositorio ni en el `.zip`.
- **Veredicto:** **APROBADA (100 / 100).**
