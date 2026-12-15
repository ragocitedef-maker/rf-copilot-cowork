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
- tests/verify_gandalf_4_pruebas.mjs: Suite reproducible (npm run test:gandalf) que audita las 4 pruebas, rotación HTTP 429, traza ReAct y Kill-Switch.
- tests/verify_ollama_live.mjs: Script vivo contra Ollama en localhost:11434 (npm run test:ollama -- --record) para registrar traza real a $0 USD.
- audit_trace.jsonl: Registro inmutable punta a punta (HITL_PROPOSAL_CREATED -> MCP_TOOL_COMMITTED / KILL_SWITCH_ABORTED) con SHA-256.

## Ejecución Local con Ollama Vivo en CITEDEF ($0 USD)
1. ollama serve && ollama pull qwen2.5:3b
2. npm install
3. cp .env.example .env (verificar LLM_PROVIDER=ollama y FALLBACK_CHAIN=ollama,groq,openrouter,huggingface)
4. npm run test:ollama -- --record (verifica Ollama vivo en :11434, calcula tokens/$0 USD y guarda el asiento en audit_trace.jsonl)
5. npm run dev (Puerto 3000)

## Auditoría Automatizada Filtro Gandalf (4 Pruebas + HTTP 429 + Kill-Switch)
- npm run test:gandalf

## Publicación en Repositorio Git Sanitizado (sin secretos)
1. git init && git add .
2. Verificar con `git status` que NO aparezcan archivos `.env` ni `node_modules/` (cubiertos por `.gitignore`)
3. git commit -m "feat: RF-CoPilot Entrega 2 Co-Work Real + Kill-Switch + ReAct"
4. git remote add origin <URL_REPO_GITHUB_O_GITLAB> && git push -u origin main

## Ejecución Standalone FastMCP (Python)
1. pip install fastmcp pydantic openai
2. python mcp_server/server.py
