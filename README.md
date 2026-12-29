# RF-CoPilot · Paquete Técnico Entrega 2 ("Zero Blind Buttons")
Autor: Sergio Rago (ragosergio48@gmail.com)
Institución: Laboratorio de Comunicaciones y Telemetría de CITEDEF
Hardware: Digilent Nexys 2 (Spartan-3E) + AD9761 + ADF4360-1 + AD8349

## Contenido del Paquete Técnico
- AGENT_BOOTSTRAP.md: Invariantes Co-Work Real y política Zero Blind Buttons.
- PRUEBA_1_ZERO_BLIND_BUTTONS.md .. PRUEBA_4_TRAZABILIDAD_Y_MULTI_IA.md: Evidencias auditables según Filtro Gandalf.
- skills/*/SKILL.md: 3 Skills progresivas cargadas bajo demanda por selección en pantalla.
- schemas/cowork_contracts.json: Contratos JSON Schema / JSON Patch RFC 6902.
- mcp_server/server.py: Servidor FastMCP + Pydantic con Recursos rf://hardware/* y Freno HITL.
- agent_runtime/multi_provider_router.py: Cliente unificado OpenAI SDK (Ollama -> Groq -> OpenRouter -> HF).
- server.ts + src/ + package.json: Prototipo full-stack Express + Vite + React con traza ReAct cruda (Secc. 3.2), ahorro empírico ($0 USD local), RecursionLimit=3, Timeout=30s y Kill-Switch (/api/cowork/kill-switch).
- .env.example + .gitignore: Variables de entorno (LLM_PROVIDER / FALLBACK_CHAIN) sin credenciales expuestas.
- tests/test_mcp_server.py: Suite unitaria/integración compatible con pytest y unittest (npm run test:python) mockeando rf://hardware/* y verificando JSON Patch RFC 6902, HITL, SHA-256 y bloqueos.
- tests/verify_gandalf_4_pruebas.mjs: Suite reproducible (npm run test:gandalf) que audita las 4 pruebas, failover Ollama 503->Groq 200, rotación HTTP 429->OpenRouter 200, SemVer (/api/skills/compatibility), bloqueo multi-operador (HTTP 409) y Kill-Switch.
- tests/verify_ollama_live.mjs: Script vivo contra Ollama en localhost:11434 (npm run test:ollama -- --record) para registrar traza real a $0 USD.
- audit_trace.jsonl: Registro inmutable punta a punta (HITL_PROPOSAL_CREATED, MCP_TOOL_COMMITTED, RESOURCE_LOCK_*, KILL_SWITCH_ABORTED) con SHA-256.

## Seguridad, Versionado SemVer y Colaboración Multi-Operador
- SemVer de Skills: GET /api/skills/compatibility valida que cada SKILL.md cumpla ^2.0.0 frente al orquestador v2.1.0 (HTTP 409 SKILL_VERSION_INCOMPATIBLE en caso contrario).
- Seguridad de Cadena de Suministro: TLS (https://) obligatorio para proveedores LLM remotos (solo localhost/127.0.0.1 admite http://). Recomendado inyectar claves vía HashiCorp Vault / Docker Secrets.
- Colaboración en Tiempo Real: WebSocket en /ws/cowork con presencia, sincronización HITL y bloqueos exclusivos por recurso (/api/cowork/locks/acquire|release, TTL 5 min, HTTP 409 RESOURCE_LOCKED).

## Ejecución Local con Ollama Vivo en CITEDEF ($0 USD)
1. ollama serve && ollama pull qwen2.5:3b
2. npm install
3. cp .env.example .env (verificar LLM_PROVIDER=ollama y FALLBACK_CHAIN=ollama,groq,openrouter,huggingface)
4. npm run test:ollama -- --record (verifica Ollama vivo en :11434, calcula tokens/$0 USD y guarda el asiento en audit_trace.jsonl)
5. npm run dev (Puerto 3000)

## Auditoría Automatizada (Python + Filtro Gandalf)
- npm run test:python (o: pytest -v tests/test_mcp_server.py)
- npm run test:gandalf

## Publicación en Repositorio Git Sanitizado (sin secretos)
1. git init && git add .
2. Verificar con `git status` que NO aparezcan archivos `.env` ni `node_modules/` (cubiertos por `.gitignore`)
3. git commit -m "feat: RF-CoPilot Entrega 2 Co-Work Real + Kill-Switch + ReAct"
4. git remote add origin <URL_REPO_GITHUB_O_GITLAB> && git push -u origin main

## Ejecución Standalone FastMCP (Python)
1. pip install fastmcp pydantic openai pytest
2. pytest -v tests/test_mcp_server.py
3. python mcp_server/server.py
