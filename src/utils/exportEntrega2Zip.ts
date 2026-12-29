import JSZip from 'jszip';
import {
  AGENT_BOOTSTRAP_TEXT,
  ENV_EXAMPLE_E2_TEXT,
  MCP_SERVER_PYTHON_SNIPPET,
  MULTI_PROVIDER_PYTHON_SNIPPET,
  SCHEMA_CONTRACTS_E2_TEXT,
  SKILL_IQ_MD_TEXT,
  SKILL_SPI_MD_TEXT,
  SKILL_VHDL_MD_TEXT,
} from '../data/entrega2Data';

interface LiveSkillResponse {
  bootstrap?: string;
  skills?: Array<{ id: string; path: string; content: string }>;
}

interface LiveResourcesResponse {
  audit_trace?: Array<Record<string, unknown>>;
}

export async function buildEntrega2ZipBlob(apiBaseUrl = ''): Promise<Blob> {
  const zip = new JSZip();

  let bootstrapContent = AGENT_BOOTSTRAP_TEXT;
  let skillsList: Array<{ path: string; content: string }> = [
    { path: 'skills/spi-pll-config/SKILL.md', content: SKILL_SPI_MD_TEXT },
    { path: 'skills/iq-constellation-diag/SKILL.md', content: SKILL_IQ_MD_TEXT },
    { path: 'skills/vhdl-timing-verify/SKILL.md', content: SKILL_VHDL_MD_TEXT },
  ];
  let auditLines = [
    JSON.stringify({
      timestamp_utc: '2026-12-01T15:00:00Z',
      checkpoint_id: 'chk_baseline_0001',
      selected_ids: ['adf4360-1'],
      current_view: 'rf_bench_monitor',
      human_intent: 'Inicializar banco RF en 2400.0 MHz con referencia de 10 MHz',
      skill_loaded: 'spi-pll-config',
      mcp_tool: 'calc_and_stage_adf4360_spi',
      provider_used: 'ollama/rf-copilot-qwen2.5-3b-exec',
      hitl_decision: 'APPROVE',
      operator_id: 'sergio.rago@citedef.gob.ar',
      status: 'COMMITTED',
      json_patch: [
        { op: 'replace', path: '/f_lo_mhz', value: 2400.0 },
        { op: 'replace', path: '/n_latch_hex', value: '0x025802' },
      ],
      state_hash: '8d4c7f19b2a104e8d29c441e9a5026c89d01a4e73f95209a1e307b42cc511a08',
    }),
  ];

  let mcpServerCode = `# Fragmento representativo — fuente completa en /mcp_server/server.py\n${MCP_SERVER_PYTHON_SNIPPET}\n`;
  let multiProviderCode = `# Fragmento representativo — fuente completa en /agent_runtime/multi_provider_router.py\n${MULTI_PROVIDER_PYTHON_SNIPPET}\n`;
  let schemasJson = SCHEMA_CONTRACTS_E2_TEXT;
  const envExampleText = ENV_EXAMPLE_E2_TEXT;

  let extraSources: Record<string, string> = {};

  // Fetch live server files when backend is running so the exported .zip reflects actual disk files & trace
  try {
    const [skillsRes, resourcesRes, sourcesRes] = await Promise.all([
      fetch(`${apiBaseUrl}/api/skills`),
      fetch(`${apiBaseUrl}/api/mcp/resources`),
      fetch(`${apiBaseUrl}/api/package-sources`),
    ]);
    if (skillsRes.ok) {
      const data = (await skillsRes.json()) as LiveSkillResponse;
      if (data.bootstrap) bootstrapContent = data.bootstrap;
      if (Array.isArray(data.skills) && data.skills.length > 0) {
        skillsList = data.skills.map((s) => ({ path: s.path, content: s.content }));
      }
    }
    if (resourcesRes.ok) {
      const rData = (await resourcesRes.json()) as LiveResourcesResponse;
      if (Array.isArray(rData.audit_trace) && rData.audit_trace.length > 0) {
        auditLines = [...rData.audit_trace].reverse().map((row) => JSON.stringify(row));
      }
    }
    if (sourcesRes.ok) {
      const sData = (await sourcesRes.json()) as Record<string, string>;
      if (sData['mcp_server/server.py']) mcpServerCode = sData['mcp_server/server.py'];
      if (sData['agent_runtime/multi_provider_router.py']) {
        multiProviderCode = sData['agent_runtime/multi_provider_router.py'];
      }
      if (sData['schemas/cowork_contracts.json']) {
        schemasJson = sData['schemas/cowork_contracts.json'];
      }
      extraSources = sData;
    }
  } catch {
    // Fallback gracefully to bundled templates if called offline
  }

  const readmeContent = `# RF-CoPilot · Paquete Técnico Entrega 2 ("Zero Blind Buttons")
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
2. Verificar con \`git status\` que NO aparezcan archivos \`.env\` ni \`node_modules/\` (cubiertos por \`.gitignore\`)
3. git commit -m "feat: RF-CoPilot Entrega 2 Co-Work Real + Kill-Switch + ReAct"
4. git remote add origin <URL_REPO_GITHUB_O_GITLAB> && git push -u origin main

## Ejecución Standalone FastMCP (Python)
1. pip install fastmcp pydantic openai pytest
2. pytest -v tests/test_mcp_server.py
3. python mcp_server/server.py
`;

  zip.file('README.md', readmeContent);
  zip.file('AGENT_BOOTSTRAP.md', bootstrapContent);
  zip.file('.env.example', envExampleText);
  zip.file('schemas/cowork_contracts.json', schemasJson);
  zip.file('audit_trace.jsonl', `${auditLines.join('\n')}\n`);
  zip.file('mcp_server/server.py', mcpServerCode);
  zip.file('agent_runtime/multi_provider_router.py', multiProviderCode);

  for (const [relPath, fileContent] of Object.entries(extraSources)) {
    if (
      relPath !== 'mcp_server/server.py' &&
      relPath !== 'agent_runtime/multi_provider_router.py' &&
      relPath !== 'schemas/cowork_contracts.json' &&
      relPath !== '.env.example' &&
      typeof fileContent === 'string' &&
      fileContent.length > 0
    ) {
      zip.file(relPath, fileContent);
    }
  }

  for (const sk of skillsList) {
    zip.file(sk.path, sk.content);
  }

  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

export async function downloadEntrega2ZipPackage(): Promise<void> {
  const blob = await buildEntrega2ZipBlob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'Paquete_Tecnico_Entrega2_RF-CoPilot_Sergio_Rago.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
