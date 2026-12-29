export interface FichaItemE2 {
  campo: string;
  especificacion: string;
}

export interface ProviderSpecE2 {
  prioridad: string;
  proveedor: string;
  endpoint: string;
  modeloRouter: string;
  modeloEjecucion: string;
  latenciaTipica: string;
  costo: string;
  condicionFallback: string;
}

export interface ValidationTestE2 {
  id: string;
  numero: number;
  titulo: string;
  puntaje: string;
  eliminatoria: boolean;
  objetivo: string;
  criterioAprobacion: string;
  evidenciaEntrada: string;
  evidenciaSalida: string;
  resultadoVerificado: string;
}

export interface RubricRowE2 {
  prueba: string;
  peso: number;
  tipo: string;
  estandarExigido: string;
  evidenciaSistema: string;
}

export const DEFAULT_REPO_URL_E2 = 'https://github.com/sergiorago/rf-copilot-cowork';

export const FICHA_TECNICA_E2: FichaItemE2[] = [
  { campo: 'Proyecto', especificacion: 'RF-CoPilot — Evolución Entrega 2 ("Zero Blind Buttons")' },
  {
    campo: 'Repositorio Git (Sanitizado)',
    especificacion: `${DEFAULT_REPO_URL_E2} (código sanitizado, mocks sintéticos y .env excluido)`,
  },
  {
    campo: 'Organización / Laboratorio',
    especificacion: 'Laboratorio de Comunicaciones y Telemetría de CITEDEF',
  },
  {
    campo: 'Autor / Responsable Técnico',
    especificacion: 'Sergio Rago (ragosergio48@gmail.com) — Modalidad Individual',
  },
  {
    campo: 'Plataforma Física',
    especificacion:
      'Digilent Nexys 2 (Xilinx Spartan-3E 50 MHz) + DAC Dual AD9761 + PLL/VCO ADF4360-1 + Modulador AD8349 en chasis 3D',
  },
  {
    campo: 'Patrón Central Entrega 2',
    especificacion:
      'Co-Work Real ("Cero Botones Ciegos"): UI Contextual -> Router Multi-Proveedor -> Skill Progresiva -> FastMCP + Freno HITL + Kill-Switch',
  },
  {
    campo: 'Protocolo MCP & Recursos',
    especificacion:
      'FastMCP sobre Python/TypeScript con Recursos vivos rf://hardware/* y rf://audit/trace + Tools tipadas Pydantic',
  },
  {
    campo: 'Freno HITL & Auditoría',
    especificacion:
      'Interrupción obligatoria interrupt() con Plan + Diff exacto + JSON Patch RFC 6902, Kill-Switch activo y audit_trace.jsonl SHA-256',
  },
  {
    campo: 'Motor IA Multi-Proveedor',
    especificacion:
      'SDK compatible OpenAI unificado por .env: Ollama local ($0) -> Groq -> OpenRouter -> Hugging Face + Planificador Determinístico',
  },
];

export const ABSTRACT_E2 =
  'Esta segunda entrega evoluciona a RF-CoPilot desde una especificación multiagente conceptual hacia una arquitectura operativa de Co-Work Real bajo el principio estricto de Cero Botones Ciegos ("Zero Blind Buttons"). Se erradica el anti-patrón de aplicación CRUD con botones que mutan estado por detrás del agente y se lo reemplaza por un flujo único en el que la interfaz de laboratorio únicamente captura la selección del operador, la vista activa y su intención ({selected_ids, current_view, human_intent, constraints}). Un orquestador conectado mediante SDK compatible con OpenAI (Ollama local a costo $0 USD como primer eslabón, con fallback automático a Groq, OpenRouter y Hugging Face) carga bajo demanda únicamente la SKILL.md pertinente desde disco, evitando prompts monolíticos. Todas las lecturas de hardware se exponen como recursos FastMCP (rf://hardware/*) y toda acción sobre el sintetizador ADF4360-1, el DAC AD9761, el modulador AD8349 o la FPGA Nexys 2 pasa exclusivamente por herramientas MCP tipadas que detienen la ejecución en un freno Human-in-the-Loop (interrupt()), exhibiendo el plan, el JSON Patch RFC 6902 y el diff exacto antes de escribir el estado y persistir la traza criptográfica en audit_trace.jsonl.';

export const BOTONES_MIGRADOS_E1_E2 = [
  {
    accionUi: 'Sintonizar f_LO en ADF4360-1',
    entrega1: 'Botón "Programar SPI" -> escritura directa de latches 24-bit sin validación cruzada',
    entrega2: 'POST /cowork/intent -> Skill spi-pll-config -> calc_and_stage_adf4360_spi -> Diff HITL',
    mcpApagado: 'Bloqueado (HTTP 503 MCP_SERVER_OFFLINE)',
  },
  {
    accionUi: 'Compensar offset DC I/Q en AD9761',
    entrega1: 'Botón "Aplicar Offset DAC" -> script/POST directo sobre registro LSB sin rango [-64,+64]',
    entrega2: 'POST /cowork/intent -> Skill iq-constellation-diag -> diagnose_and_stage_iq_cal -> Diff HITL',
    mcpApagado: 'Bloqueado (HTTP 503 MCP_SERVER_OFFLINE)',
  },
  {
    accionUi: 'Ajustar excitación LO en AD8349',
    entrega1: 'Slider/Botón directo sobre nivel dBm sin guarda RF <= -10 dBm',
    entrega2: 'POST /cowork/intent -> Skill iq-constellation-diag -> guarda <= -10 dBm -> Diff HITL',
    mcpApagado: 'Bloqueado (HTTP 503 MCP_SERVER_OFFLINE)',
  },
  {
    accionUi: 'Reconfigurar divisor VHDL en Nexys 2',
    entrega1: 'Botón "Grabar JTAG/Clock" -> disparo directo de script sin margen setup >= 5 ns',
    entrega2: 'POST /cowork/intent -> Skill vhdl-timing-verify -> verify_and_stage_vhdl_clocking -> HITL',
    mcpApagado: 'Bloqueado (HTTP 503 MCP_SERVER_OFFLINE)',
  },
];

export const ZERO_BLIND_BUTTONS_COMPARISON = [
  {
    dimension: 'Disparo de acciones en UI',
    antipatron:
      'Botón "Aplicar 2450 MHz" ejecuta una ruta REST directa hacia la base de datos o SPI mientras un chatbot lateral solo responde texto.',
    coworkReal:
      'Ningún botón muta hardware ni BD. La UI solo permite seleccionar componentes (selected_ids) y enviar intención contextual al agente/MCP.',
  },
  {
    dimension: 'Carga de instrucciones IA',
    antipatron:
      'Prompt monolítico de ~4.850 tokens pegando todos los datasheets de ADF4360-1, AD9761, AD8349 y Nexys 2 en cada turno.',
    coworkReal:
      'AGENT_BOOTSTRAP.md (~280 tokens) + carga progresiva bajo demanda de 1 sola SKILL.md (~350-420 tokens) según selected_ids (ahorro ~92%).',
  },
  {
    dimension: 'Aritmética de registros RF',
    antipatron:
      'El LLM calcula mentalmente bits de latches 24-bit (R, Control, N), propenso a errores hexadecimales o violación de f_PFD <= 8 MHz.',
    coworkReal:
      'Delegación absoluta a MCP Tool tipada (calc_and_stage_adf4360_spi) con validación Pydantic y chequeo determinístico A < B.',
  },
  {
    dimension: 'Seguridad ante apagado de IA/MCP',
    antipatron:
      'Si el agente falla o se apaga, los formularios siguen escribiendo directo a la base de datos sin control físico ni trazabilidad.',
    coworkReal:
      'Con MCP_ENABLED=false el servidor bloquea toda mutación con HTTP 503 MCP_SERVER_OFFLINE (Prueba 1 eliminatoria).',
  },
  {
    dimension: 'Confirmación de cambios sensibles',
    antipatron:
      'Ejecución silenciosa o diálogo genérico "¿Está seguro?" sin mostrar los valores reales que cambiarán en hardware.',
    coworkReal:
      'Freno HITL interrupt() obligatorio: muestra Plan, Diff exacto campo-por-campo (actual vs propuesto) y JSON Patch RFC 6902 antes de mutar.',
  },
];

export const PROVIDER_MATRIX_E2: ProviderSpecE2[] = [
  {
    prioridad: '1 (Primario Local)',
    proveedor: 'Ollama Local (CPU/GPU CITEDEF)',
    endpoint: 'http://localhost:11434/v1',
    modeloRouter: 'rf-copilot-qwen2.5-3b-router',
    modeloEjecucion: 'rf-copilot-qwen2.5-3b-exec',
    latenciaTipica: '< 220 ms (Router) · 100% offline',
    costo: '$0,00 USD / tok',
    condicionFallback: 'Timeout > 3.5 s o daemon Ollama apagado',
  },
  {
    prioridad: '2 (Fallback Cloud #1)',
    proveedor: 'Groq LPU Inference API',
    endpoint: 'https://api.groq.com/openai/v1',
    modeloRouter: 'llama-3.1-8b-instant',
    modeloEjecucion: 'llama-3.3-70b-versatile',
    latenciaTipica: '140 - 380 ms TTFT',
    costo: 'Free tier / Pay-as-you-go',
    condicionFallback: 'HTTP 429 rate-limit, 5xx o API key ausente',
  },
  {
    prioridad: '3 (Fallback Cloud #2)',
    proveedor: 'OpenRouter Multi-Model Gateway',
    endpoint: 'https://openrouter.ai/api/v1',
    modeloRouter: 'qwen/qwen-2.5-72b-instruct',
    modeloEjecucion: 'qwen/qwen-2.5-72b-instruct',
    latenciaTipica: '600 - 1.400 ms TTFT',
    costo: 'Crédito prepago acotado',
    condicionFallback: 'Error de red, cuota agotada o timeout',
  },
  {
    prioridad: '4 (Fallback Cloud #3)',
    proveedor: 'Hugging Face Inference Router',
    endpoint: 'https://router.huggingface.co/v1',
    modeloRouter: 'Qwen/Qwen2.5-7B-Instruct',
    modeloEjecucion: 'Qwen/Qwen2.5-7B-Instruct',
    latenciaTipica: '700 - 1.800 ms TTFT',
    costo: 'HF Inference Tier',
    condicionFallback: 'Escalamiento al Guard Determinístico RF',
  },
];

export const PRUEBAS_VALIDACION_E2: ValidationTestE2[] = [
  {
    id: 'prueba-1',
    numero: 1,
    titulo: 'Cero Botones Ciegos — Apagado del Agente / Servidor MCP',
    puntaje: '30 pts',
    eliminatoria: true,
    objetivo:
      'Demostrar operativa y arquitectónicamente (PRUEBA_1_ZERO_BLIND_BUTTONS.md) que cuando el servidor MCP o agente está desactivado (MCP_ENABLED=false), ningún botón ni endpoint del sistema logra mutar registros, calibrar DAC o reconfigurar FPGA por detrás.',
    criterioAprobacion:
      'Toda petición POST a /api/cowork/intent, /cowork/intent, /api/cowork/hitl/resolve, /cowork/approve o /api/mcp/reset retorna HTTP 503 MCP_SERVER_OFFLINE con mutation_blocked=true y rf://hardware/* intacto.',
    evidenciaEntrada:
      '1) Toggle MCP_ENABLED=false via POST /api/mcp/toggle {enabled:false}\n2) POST /cowork/intent {selected_ids:["adf4360-1"], human_intent:"Sintonizar LO a 2450.0 MHz"}',
    evidenciaSalida:
      'HTTP 503 {"error":"MCP_SERVER_OFFLINE","mutation_blocked":true,"detail":"Agente/MCP desactivado. Zero Blind Buttons impide mutar datos."}',
    resultadoVerificado: 'APROBADA · Cero mutaciones posibles sin MCP activo (0 campos modificados).',
  },
  {
    id: 'prueba-2',
    numero: 2,
    titulo: 'Selección Contextual en UI + Carga Dinámica de SKILL.md',
    puntaje: '25 pts',
    eliminatoria: false,
    objetivo:
      'Evidenciar (PRUEBA_2_SELECCION_Y_SKILL.md) que la selección del operador ({selected_ids, current_view, human_intent, constraints}) activa dinámicamente únicamente la SKILL.md pertinente desde disco, evitando inyectar un system prompt monolítico.',
    criterioAprobacion:
      'Seleccionar adf4360-1 carga skills/spi-pll-config/SKILL.md; seleccionar ad9761/ad8349 carga skills/iq-constellation-diag/SKILL.md; seleccionar nexys2 carga skills/vhdl-timing-verify/SKILL.md con lectura focalizada del MCP Resource.',
    evidenciaEntrada:
      'POST /cowork/intent {selected_ids:["ad9761","ad8349"], current_view:"iq_constellation", human_intent:"Fuga LO -22.5 dBc, aplicar offset I=-14 Q=+9"}',
    evidenciaSalida:
      'skill_loaded="iq-constellation-diag" · 2 Skills no cargadas · progressive_skill_tokens=433 vs monolithic_prompt_tokens=4850 (91% ahorro).',
    resultadoVerificado: 'APROBADA · Leyó selected_ids reales y cargó la SKILL.md exacta.',
  },
  {
    id: 'prueba-3',
    numero: 3,
    titulo: 'Freno HITL Obligatorio (interrupt()) con Diff Exacto antes de Mutar',
    puntaje: '25 pts',
    eliminatoria: true,
    objetivo:
      'Verificar (PRUEBA_3_FRENO_HITL_DIFF.md) que ante toda operación sensible el flujo pausa en HITL_INTERRUPT_WAIT / HITL_DIFF_CARD con status AWAITING_HUMAN_APPROVAL, sin mutar hardware, y bloquea físicamente entradas inseguras.',
    criterioAprobacion:
      'Fase 1 retorna ui_component="HITL_DIFF_CARD" y proposal_id con 0 mutaciones en rf://hardware/*. Fase 2 via POST /cowork/approve ({proposal_id, approved:true/false, reviewed_by}) aplica o cancela con JSON Patch RFC 6902.',
    evidenciaEntrada:
      'A) Caso válido: f_lo_target_mhz=2450.0, f_pfd=250 kHz -> approve=true/false\nB) Caso inseguro: f_pfd=10 MHz (> 8 MHz)',
    evidenciaSalida:
      'A) Fase 1: HITL_DIFF_CARD (2400.0->2450.0 MHz). Fase 2: COMMITTED (o CANCELLED_BY_HUMAN).\nB) HTTP 422 SAFETY_GUARD_BLOCKED.',
    resultadoVerificado: 'APROBADA · Freno HITL bifásico y guardrails físicos verificados.',
  },
  {
    id: 'prueba-4',
    numero: 4,
    titulo: 'Trazabilidad Completa Punta a Punta + Resiliencia Multi-Proveedor',
    puntaje: '20 pts',
    eliminatoria: false,
    objetivo:
      'Auditar (PRUEBA_4_TRAZABILIDAD_Y_MULTI_IA.md) el registro inmutable en dos etapas (HITL_PROPOSAL_CREATED y MCP_TOOL_COMMITTED) en audit_trace.jsonl junto con LLM_PROVIDER y FALLBACK_CHAIN en .env.example sin credenciales expuestas.',
    criterioAprobacion:
      'audit_trace.jsonl encadena timestamp, stage, proposal_id, selected_ids, skill_loaded, mcp_tool, reviewed_by, json_patch y state_hash SHA-256; .env excluido en .gitignore y .env.example limpio.',
    evidenciaEntrada:
      'npm run test:gandalf (rotación Ollama 503->Groq 429->OpenRouter 200) + npm run test:ollama -- --record (Ollama vivo en 127.0.0.1:11434).',
    evidenciaSalida:
      'Ollama vivo: ollama/qwen2.5:0.5b (25.978 ms, $0 USD, chk_1bb4ea25da) + Fallback cloud verificado ante 429 + audit_trace.jsonl SHA-256.',
    resultadoVerificado: 'APROBADA · Ollama local vivo ($0 USD), rotación HTTP 429->200 y trazabilidad 100/100.',
  },
];

export const COWORK_WORKFLOW_PHASES = [
  {
    paso: '1. Selección Contextual en Banco RF',
    rolHumano: 'Selecciona tarjeta(s) de hardware (ej. adf4360-1 o ad9761+ad8349) y redacta la intención y cotas.',
    rolAgente: 'Recibe el payload estructurado {selected_ids, current_view, human_intent, constraints} sin mutar estado.',
    garantiaTecnica: 'Ningún botón realiza POST directo a SPI/JTAG/BD.',
  },
  {
    paso: '2. Enrutamiento SLM + Skill Progresiva',
    rolHumano: 'Supervisa en pantalla qué archivo SKILL.md se inyectó y qué proveedor respondió en la cadena.',
    rolAgente: 'SLM Tier 1 (Ollama / Groq) lee selected_ids y carga únicamente la SKILL.md pertinente desde ./skills/.',
    garantiaTecnica: 'Reducción >90% de tokens vs prompt monolítico; fallback automático sin bloqueo.',
  },
  {
    paso: '3. Ejecución Tipada Pydantic & Guardrails',
    rolHumano: 'Recibe alertas inmediatas si solicitó parámetros físicamente destructivos o fuera de datasheet.',
    rolAgente: 'Invoca MCP Tool tipada (calc_and_stage_adf4360_spi / diagnose_and_stage_iq_cal) con validación estricta.',
    garantiaTecnica: 'Aritmética entera verificada (B=612, A=8, N_Latch=0x026422 para 2450 MHz).',
  },
  {
    paso: '4. Freno HITL (interrupt) + Diff Exacto',
    rolHumano: 'Inspecciona el Diff Actual vs Propuesto + RFC 6902 JSON Patch y presiona Aprobar o Rechazar.',
    rolAgente: 'Permanece suspendido en HITL_INTERRUPT_WAIT con el recurso rf://hardware/* intacto.',
    garantiaTecnica: 'Cero efectos irreversibles sin firma explícita del operador.',
  },
  {
    paso: '5. Persistencia & Auditoría SHA-256',
    rolHumano: 'Verifica la actualización en vivo del recurso MCP y el asiento trazable en audit_trace.jsonl.',
    rolAgente: 'Aplica el JSON Patch aprobado, recalcula SHA-256 del estado y cierra el ciclo append-only.',
    garantiaTecnica: 'Reproducibilidad total para auditorías técnicas de CITEDEF.',
  },
];

export const RUBRICA_ENTREGA_2: RubricRowE2[] = [
  {
    prueba: 'Prueba 1 · Cero Botones Ciegos (Apagado MCP)',
    peso: 30,
    tipo: 'Eliminatoria',
    estandarExigido:
      'Al poner MCP_ENABLED=false o detener el servidor MCP, ninguna mutación, guardado ni acción central puede ejecutarse.',
    evidenciaSistema:
      'Interruptor vivo MCP_ENABLED en consola + guarda HTTP 503 MCP_SERVER_OFFLINE en /api/cowork/* y server.py _require_mcp_enabled().',
  },
  {
    prueba: 'Prueba 2 · Selección Contextual + Carga de Skill',
    peso: 25,
    tipo: 'Obligatoria',
    estandarExigido:
      'La selección del usuario activa dinámicamente una SKILL.md modular desde el estado compartido en lugar de un prompt gigante.',
    evidenciaSistema:
      '3 archivos SKILL.md independientes + inspector vivo de tokens progresivos (~400 tok vs ~4850 tok monolítico).',
  },
  {
    prueba: 'Prueba 3 · Freno HITL con Diff Exacto antes de Mutar',
    peso: 25,
    tipo: 'Eliminatoria',
    estandarExigido:
      'Ante operaciones sensibles, el agente detiene la ejecución (interrupt()), muestra plan + diff exacto y espera aprobación humana.',
    evidenciaSistema:
      'Checkpoint HITL_INTERRUPT_WAIT con tabla Antes/Después + JSON Patch RFC 6902 y botones Aprobar/Rechazar trazados.',
  },
  {
    prueba: 'Prueba 4 · Trazabilidad Completa + Resiliencia Multi-Proveedor',
    peso: 20,
    tipo: 'Obligatoria',
    estandarExigido:
      'Registro verificable punta a punta en audit_trace.jsonl + SDK compatible OpenAI con fallback .env sin credenciales reales.',
    evidenciaSistema:
      'Visor audit_trace.jsonl (SHA-256), trazabilidad de fallback en UI HITL y suite npm run test:gandalf (503 -> HTTP 429 -> OpenRouter 200).',
  },
];

// Textos completos embebidos para exportación del Paquete Técnico (.zip) y PDF
export const AGENT_BOOTSTRAP_TEXT = `# AGENT_BOOTSTRAP · RF-CoPilot (CITEDEF · Entrega 2 Co-Work Real)

## 1. Identidad y Misión Operativa
Eres el orquestador **RF-CoPilot** del **Laboratorio de Comunicaciones y Telemetría de CITEDEF**. Asistes a operadores técnicos e ingenieros en la configuración, verificación y calibración del demostrador de modulación digital (**Digilent Nexys 2 Spartan-3E + AD9761 + ADF4360-1 + AD8349**).

## 2. Invariantes Arquitectónicas ("Zero Blind Buttons")
1. **Prohibición de Mutación Directa:** La interfaz de usuario jamás escribe registros SPI, modifica parámetros VHDL ni calibra offsets a espaldas tuyas. Toda acción parte de un payload contextual \`{selected_ids, current_view, human_intent, constraints}\`.
2. **Bloqueo Total sin MCP (\`MCP_ENABLED=false\`):** Si el servidor FastMCP no responde o está desactivado, debés rechazar toda operación de escritura o cálculo productivo con error explícito \`MCP_SERVER_OFFLINE\`.
3. **Carga Progresiva de Skills (\`SKILL.md\`):** Está prohibido inyectar manuales completos en un prompt monolítico. El Router SLM lee \`selected_ids\` y \`current_view\` y carga bajo demanda **únicamente** la \`SKILL.md\` pertinente de \`./skills/*/SKILL.md\`.
4. **Freno Obligatorio HITL (\`interrupt()\`):** Antes de invocar cualquier MCP Tool que modifique el estado vivo de \`rf://hardware/*\`, debés detener la ejecución, emitir el plan y presentar el **Diff exacto (valor actual vs. valor propuesto + JSON Patch RFC 6902)** esperando confirmación humana explícita.
5. **Trazabilidad Punta a Punta:** Toda interacción validada o rechazada se persiste en \`audit_trace.jsonl\` (\`Selección Humana -> Skill -> MCP Tool -> HITL -> Estado\`).`;

export const SKILL_SPI_MD_TEXT = `---
name: spi-pll-config
version: 2.0.0
target_components: ["adf4360-1"]
triggers: ["adf4360", "pll", "spi", "24-bit", "latch", "f_lo", "muxout", "lock", "pfd", "vco"]
allowed_mcp_resources: ["rf://hardware/adf4360-1", "rf://audit/trace"]
allowed_mcp_tools: ["calc_and_stage_adf4360_spi"]
requires_hitl: true
---

# SKILL: Síntesis y Verificación SPI para PLL/VCO ADF4360-1

## Reglas Físicas y de Seguridad Obligatorias
1. Prohibición de cálculo manual por LLM: delegar aritmética a calc_and_stage_adf4360_spi.
2. Límite estricto PFD: f_PFD = f_REF / R <= 8.0 MHz.
3. Condición preescaler dual: A < B y B >= 3, verificando N = B * P + A y f_LO = N * f_PFD.
4. Secuencia SPI obligatoria: R Latch -> Control Latch -> N Latch con retardo >= 15 ms.`;

export const SKILL_IQ_MD_TEXT = `---
name: iq-constellation-diag
version: 2.0.0
target_components: ["ad9761", "ad8349"]
triggers: ["ad9761", "ad8349", "iq", "constelacion", "evm", "fuga", "portadora", "16-qam", "qpsk", "cuadratura", "offset"]
allowed_mcp_resources: ["rf://hardware/ad9761", "rf://hardware/ad8349", "rf://audit/trace"]
allowed_mcp_tools: ["diagnose_and_stage_iq_cal"]
requires_hitl: true
---

# SKILL: Calibración I/Q y Diagnóstico de Constelaciones (AD9761 + AD8349)

## Reglas Físicas y de Seguridad Obligatorias
1. Diferenciar sincronismo digital IQWR/IQRESET (intercambio I/Q en AD9761) de error de cuadratura en grados o fuga LO analógica en AD8349.
2. Protección RF: prohibido proponer excitación LO/BB > -10 dBm sin atenuador certificado.
3. Compensación DC digital acotada al rango [-64, +64] LSB en bus de 10 bits.`;

export const SKILL_VHDL_MD_TEXT = `---
name: vhdl-timing-verify
version: 2.0.0
target_components: ["nexys2"]
triggers: ["nexys2", "fpga", "vhdl", "spartan", "clock", "baud", "baudios", "iqwr", "iqreset", "ucf", "timing"]
allowed_mcp_resources: ["rf://hardware/nexys2", "rf://audit/trace"]
allowed_mcp_tools: ["verify_and_stage_vhdl_clocking"]
requires_hitl: true
---

# SKILL: Verificación de Clocking VHDL y Sincronismo Multiplexado (Nexys 2 Spartan-3E)

## Reglas Físicas y de Seguridad Obligatorias
1. Reloj base fijo de placa Nexys 2: 50.0 MHz.
2. División entera exacta: 50 MHz / (target_baud_ksps * osr) entero y timing_margin_ns >= 5.0 ns.
3. Compuerta JTAG HITL obligatoria antes de grabar divisores o polaridad de flanco IQWR.`;

export const ENV_EXAMPLE_E2_TEXT = `MCP_ENABLED="true"
HITL_REQUIRED="true"
AUDIT_TRACE_PATH="./audit_trace.jsonl"
LLM_PROVIDER="ollama"
FALLBACK_CHAIN="ollama,groq,openrouter,huggingface"

# 1. Ollama Local ($0 USD, offline CITEDEF)
OLLAMA_AUTO_PROBE="true"
OLLAMA_BASE_URL="http://localhost:11434/v1"
OLLAMA_API_KEY="ollama"
OLLAMA_ROUTER_MODEL="rf-copilot-qwen2.5-3b-router"
OLLAMA_EXEC_MODEL="rf-copilot-qwen2.5-3b-exec"

# 2. Groq Cloud (Opcional, costo $0 con Ollama local)
GROQ_BASE_URL="https://api.groq.com/openai/v1"
# GROQ_API_KEY="MY_GROQ_API_KEY"
GROQ_ROUTER_MODEL="llama-3.1-8b-instant"
GROQ_EXEC_MODEL="llama-3.3-70b-versatile"

# 3. OpenRouter / 4. Hugging Face Router (Opcionales)
OPENROUTER_BASE_URL="https://openrouter.ai/api/v1"
# OPENROUTER_API_KEY="MY_OPENROUTER_API_KEY"
HF_BASE_URL="https://router.huggingface.co/v1"
# HF_TOKEN="MY_HF_TOKEN"`;

export const SCHEMA_CONTRACTS_E2_TEXT = `{
  "CoWorkIntentPayload": {
    "required": ["selected_ids", "current_view", "human_intent", "constraints"],
    "selected_ids": ["adf4360-1 | ad9761 | ad8349 | nexys2"],
    "current_view": "rf_bench_monitor | spi_synthesizer | iq_constellation | fpga_timing"
  },
  "JsonPatchOperation (RFC 6902)": {
    "op": "replace | add | remove",
    "path": "/campo_recurso",
    "value": "nuevo_valor_tipado"
  },
  "HitlCheckpointDecision": {
    "checkpoint_id": "chk_<hex>",
    "decision": "APPROVE | REJECT",
    "operator_id": "sergio.rago@citedef.gob.ar"
  }
}`;

export const MCP_SERVER_PYTHON_SNIPPET = `class SpiConfigInput(BaseModel):
    f_ref_mhz: float = Field(default=10.0, gt=0, le=100.0)
    f_lo_target_mhz: float = Field(..., ge=2400.0, le=2483.5)
    pfd_spacing_khz: float = Field(default=250.0, gt=0, le=8000.0)
    prescaler_p: Literal["8/9", "16/17", "32/33"] = "16/17"

@mcp.resource("rf://hardware/adf4360-1")
def read_adf4360_resource() -> str:
    return json.dumps(LIVE_HARDWARE_STATE["adf4360-1"], indent=2)

@mcp.tool()
def calc_and_stage_adf4360_spi(payload: SpiConfigInput) -> dict[str, Any]:
    _require_mcp_enabled()  # Bloquea con RuntimeError si MCP_ENABLED=false
    p_val = int(payload.prescaler_p.split("/")[0])
    f_pfd_mhz = payload.pfd_spacing_khz / 1000.0
    r_counter = round(payload.f_ref_mhz / f_pfd_mhz)
    n_total = round(payload.f_lo_target_mhz / f_pfd_mhz)
    b_counter, a_counter = divmod(n_total, p_val)
    if a_counter >= b_counter:
        raise ValueError(f"Restricción violada: A ({a_counter}) >= B ({b_counter})")
    # Registra checkpoint HITL_INTERRUPT_WAIT y retorna Diff + JSON Patch RFC 6902`;

export const MULTI_PROVIDER_PYTHON_SNIPPET = `def invoke_with_fallback(messages, role="exec", timeout_s=12.0):
    attempts = []
    for endpoint in build_provider_chain():  # ollama -> groq -> openrouter -> huggingface
        if endpoint.name != "ollama" and (not endpoint.api_key or endpoint.api_key.startswith("MY_")):
            attempts.append({"provider": endpoint.name, "status": "skipped_missing_key"})
            continue
        model = endpoint.router_model if role == "router" else endpoint.exec_model
        try:
            client = OpenAI(base_url=endpoint.base_url, api_key=endpoint.api_key, timeout=timeout_s)
            resp = client.chat.completions.create(
                model=model, messages=messages, temperature=0.1,
                response_format={"type": "json_object"},
            )
            return {"provider": endpoint.name, "model": model, "output": json.loads(resp.choices[0].message.content)}
        except Exception as exc:
            attempts.append({"provider": endpoint.name, "status": f"fallback:{type(exc).__name__}"})`;

export const REACT_TRACE_VERBATIM_E2 = `THOUGHT: Operador selecciono ["adf4360-1"] con intencion "Sintonizar oscilador local en 2450.0 MHz con PFD 250 kHz". Regla Co-Work prohibe calculo manual de registros RF -> cargar unicamente skills/spi-pll-config/SKILL.md y validar via ollama/qwen2.5:0.5b (RecursionLimit=3, timeout=90s CPU).
ACTION: read_mcp_resource("rf://hardware/adf4360-1") -> call_mcp_tool("calc_and_stage_adf4360_spi", args_sanitized)
OBSERVATION: f_lo_mhz: 2400 MHz -> 2450 MHz | b_counter: 600 -> 612 | a_counter: 0 -> 8 | n_latch_hex: 0x025802 -> 0x026422
FINAL ANSWER: Propuesta chk_1bb4ea25da preparada en pausa HITL (HITL_INTERRUPT_WAIT) sobre rf://hardware/adf4360-1. Hardware sin mutar hasta aprobacion humana.`;

export const EMPIRICAL_SAVINGS_E2 = [
  {
    escenario: 'Prompt Monolítico Cloud (4 datasheets)',
    tokensPorTurno: '4.850 tok',
    costoPorTurnoUsd: '$0,01455 USD',
    costo100TurnosUsd: '$1,46 USD',
    observacion: 'Alto riesgo de alucinación hexadecimal y saturación de contexto.',
  },
  {
    escenario: 'Skill Progresiva + Cloud Fallback (Groq/OpenRouter)',
    tokensPorTurno: '~417 tok (-91%)',
    costoPorTurnoUsd: '$0,00125 USD',
    costo100TurnosUsd: '$0,13 USD',
    observacion: 'Ahorro de 4.433 tokens/turno (~$0,0133 USD/turno ahorrados).',
  },
  {
    escenario: 'Skill Progresiva + Ollama Local Vivo (127.0.0.1:11434)',
    tokensPorTurno: '417 tok (-91%)',
    costoPorTurnoUsd: '$0,00000 USD',
    costo100TurnosUsd: '$0,00 USD',
    observacion:
      'Medido en vivo con ollama/qwen2.5:0.5b en antiX CPU (1,79 GB RAM · 25,98 s · chk_1bb4ea25da).',
  },
];

export const LIVE_OLLAMA_EVIDENCE_E2 = [
  { campo: 'Host & Sistema Operativo', valor: 'sergio@antix1 (antiX Linux Trixie, 1,79 GB RAM, modo CPU)' },
  { campo: 'Modelo & Endpoint Vivo', valor: 'ollama/qwen2.5:0.5b (GGUF Q4_K_M) en http://127.0.0.1:11434/v1' },
  { campo: 'Latencia & Costo Medidos', valor: '25.978 ms en CPU · $0,00000 USD (0 salida a internet)' },
  { campo: 'Ahorro Empírico Medido', valor: '4.433 tokens ahorrados por turno (91%) · ~$0,0133 USD/turno evitados' },
  { campo: 'Asiento Real en audit_trace.jsonl', valor: 'chk_1bb4ea25da (HITL_INTERRUPT_WAIT, n_latch_hex 0x025802 -> 0x026422)' },
];

export const CYBERSECURITY_MATRIX_E2 = [
  {
    vector: '1. Data Poisoning / Prompt Injection en Skills',
    amenaza:
      'Manipulación de intención humana o texto inyectado para alterar frecuencias fuera de banda ISM o saltar validaciones.',
    mitigacion:
      'Skills aisladas en disco con YAML frontmatter (allowed_mcp_tools / allowed_mcp_resources), validación Pydantic estricta y bloqueo determinístico HTTP 422 SAFETY_GUARD_BLOCKED.',
    estado: 'Verificado (Prueba 3B HTTP 422)',
  },
  {
    vector: '2. Permisos SQL / Recursos de Solo Lectura',
    amenaza:
      'Escritura directa no autorizada en base de datos, registros SPI o estado de hardware por rutas REST paralelas.',
    mitigacion:
      'Separación física entre MCP Resources de solo lectura (rf://hardware/*, SELECT en pgvector) y MCP Tools mutadoras sujetas a MCP_ENABLED=true y compuerta HITL.',
    estado: 'Verificado (Prueba 1 HTTP 503)',
  },
  {
    vector: '3. Bucle Infinito / Denegación de Servicio (DoS)',
    amenaza:
      'Ciclo Worker <-> Critic sin convergencia consumiendo CPU/RAM o colgando la consola del operador.',
    mitigacion:
      'RecursionLimit estricto k_max=3, detector SHA-256 de llamadas repetidas, timeout de 30 s en servidor (HTTP 504) y botón Kill-Switch UI con AbortController + POST /api/cowork/kill-switch.',
    estado: 'Verificado (Abort + Audit JSONL)',
  },
  {
    vector: '4. Fuga de Secretos en Memoria y Empaquetado',
    amenaza:
      'Exposición accidental de API keys de Groq/OpenRouter/HF o configuraciones reales de CITEDEF en GitHub o .zip.',
    mitigacion:
      '.gitignore excluye .env*, collectWebPrototypeSources() nunca empaqueta .env ni claves reales y .env.example solo expone placeholders comentados.',
    estado: 'Verificado (Anti-Leak 0 secretos)',
  },
];

export const DEV_TOOLS_COMPARISON_E2 = [
  {
    herramienta: 'Ollama Local (Qwen2.5-3B Q4_K_M)',
    rolEnProyecto: 'Motor SLM primario offline en laboratorio CITEDEF',
    costo: '$0,00 USD (CPU local)',
    ventajaClave: '100% soberanía de datos RF, sin internet ni límites HTTP 429.',
    limitacion: 'Requiere daemon local activo en localhost:11434 y ~1.9 GB RAM libre.',
  },
  {
    herramienta: 'Groq LPU (Llama-3.1-8B / 3.3-70B)',
    rolEnProyecto: 'Fallback Cloud #1 de baja latencia',
    costo: 'Free tier / Pay-as-you-go',
    ventajaClave: 'Inferencia ultrarrápida (140-380 ms TTFT) compatible con SDK OpenAI.',
    limitacion: 'Cuota gratuita sujeta a HTTP 429 en ráfagas sostenidas.',
  },
  {
    herramienta: 'OpenRouter & Hugging Face Router',
    rolEnProyecto: 'Fallback Cloud #2 y #3 multi-modelo',
    costo: 'Crédito acotado / Tier gratuito',
    ventajaClave: 'Alta disponibilidad ante HTTP 429 de Groq usando el mismo cliente OpenAI.',
    limitacion: 'Mayor latencia (600-1800 ms) y requiere fallback sin response_format en algunos modelos.',
  },
  {
    herramienta: 'FastMCP + Pydantic v2 + Express/TS',
    rolEnProyecto: 'Plano de herramientas tipadas, Recursos rf://* y Freno HITL',
    costo: '$0,00 USD (Open Source)',
    ventajaClave: 'Cero alucinación aritmética (latches 24-bit, JSON Patch RFC 6902 y SHA-256).',
    limitacion: 'Exige definir contratos JSON estrictos antes de codificar la interfaz.',
  },
];

export const FALLBACK_OLLAMA_TO_GROQ_LOG_E2 = `[1/3] POST /cowork/intent {selected_ids:["adf4360-1"], f_lo_target_mhz:2450.0}
[2/3] [LLM Router] Intento #1 -> ollama (127.0.0.1:11434/v1)
      FALLO HTTP 503: Ollama daemon offline -> Conmutacion automatica activada
[3/3] [LLM Router] Intento #2 -> groq (https://api.groq.com/openai/v1 · TLS 1.3)
      OK HTTP 200 -> provider_used="groq/llama-3.1-8b-instant" | skill_version="2.0.0"
      fallback_attempts: ollama:fallback_http_503 -> groq:ok`;

export const SKILL_COMPATIBILITY_POLICY_E2 = [
  {
    componente: 'Orquestador API (server.ts / multi_provider_router.py)',
    version: '2.1.0',
    regla: 'Exige Skills SemVer ^2.0.0 (major == 2); rechazo HTTP 409 SKILL_VERSION_INCOMPATIBLE.',
  },
  {
    componente: 'skills/spi-pll-config/SKILL.md',
    version: '2.0.0',
    regla: 'Compatible (^2.0.0) · Tool calc_and_stage_adf4360_spi + RFC 6902.',
  },
  {
    componente: 'skills/iq-constellation-diag/SKILL.md',
    version: '2.0.0',
    regla: 'Compatible (^2.0.0) · Tool diagnose_and_stage_iq_cal (LO <= -10 dBm).',
  },
  {
    componente: 'skills/vhdl-timing-verify/SKILL.md',
    version: '2.0.0',
    regla: 'Compatible (^2.0.0) · Tool verify_and_stage_vhdl_clocking (50 MHz).',
  },
  {
    componente: 'Endpoint de Auditoría SemVer',
    version: 'GET /api/skills/compatibility',
    regla: 'Retorna versión del orquestador, rango requerido y compatibilidad por archivo.',
  },
];

export const SUPPLY_CHAIN_SECURITY_E2 = [
  {
    control: 'Gestión de Secretos (Zero .env en Git/ZIP)',
    implementacion:
      'Inyección por variables de entorno en contenedores seguros (Docker Secrets / HashiCorp Vault / KMS); .env* excluido en .gitignore y collectWebPrototypeSources().',
  },
  {
    control: 'Cifrado en Tránsito (TLS 1.2+/1.3)',
    implementacion:
      'server.ts y multi_provider_router.py rechazan URLs http:// para proveedores LLM remotos no-loopback (solo https:// TLS). Excepción explícita únicamente en dev con ALLOW_INSECURE_REMOTE_HTTP=true.',
  },
  {
    control: 'Rotación y Principio de Mínimo Privilegio',
    implementacion:
      'Claves por proveedor con scopes de inferencia únicamente (sin permisos de facturación/admin), rotación trimestral y detección de placeholders MY_*.',
  },
];

export const MULTI_OPERATOR_COLLAB_E2 = [
  {
    capa: 'Canal en Tiempo Real',
    detalle: 'WebSocket nativo (ws) montado en Express (/ws/cowork) con reconexión automática e idempotencia.',
  },
  {
    capa: 'Presencia & Sincronización HITL',
    detalle: 'Eventos presence:update, hitl:staged, hitl:resolved, killswitch:triggered y hardware:updated.',
  },
  {
    capa: 'Bloqueo Exclusivo por Recurso',
    detalle: 'POST /api/cowork/locks/acquire|release (TTL 5 min); otros operadores reciben HTTP 409 RESOURCE_LOCKED.',
  },
  {
    capa: 'Auditoría de Concurrencia',
    detalle: 'Eventos RESOURCE_LOCK_ACQUIRED y RESOURCE_LOCK_RELEASED persistidos con SHA-256 en audit_trace.jsonl.',
  },
];

export const PYTEST_SUITE_SUMMARY_E2 =
  'tests/test_mcp_server.py (npm run test:python · compatible con pytest y unittest): valida los 4 recursos rf://hardware/*, JSON Patch RFC 6902 exacto de calc_and_stage_adf4360_spi (2450 MHz -> N_Latch 0x026422), freno HITL aprobar/rechazar + SHA-256 en audit_trace.jsonl, divisor VHDL válido/inválido, bloqueo MCP_ENABLED=false y validación Pydantic.';

