export interface FichaCampo {
  campo: string;
  especificacion: string;
}

export interface GraphNodeSpec {
  id: string;
  label: string;
  roleType: 'Control' | 'Especialista' | 'Auditoría' | 'Compuerta' | 'Seguridad';
  modelTier: string;
  maxLatencyMs: number;
  maxTokensOut: number;
  responsabilidad: string;
  limitesAccion: string;
  tools: string[];
  contractName: string;
  contractSample: string;
}

export interface ExecutionStep {
  step: number;
  node: string;
  tier: string;
  action: string;
  payloadSummary: string;
  verdict: string;
  tokensIn: number;
  tokensOut: number;
  cumulativeTokens: number;
}

export interface DryRunScenario {
  id: string;
  title: string;
  studentPrompt: string;
  hardwareContext: string;
  outcome: string;
  steps: ExecutionStep[];
}

export const FICHA_TECNICA: FichaCampo[] = [
  {
    campo: 'Nombre del Proyecto',
    especificacion:
      'RF-CoPilot: Sistema Multiagente de Asistencia para Síntesis de Registros SPI (ADF4360-1), Calibración I/Q (AD9761/AD8349) y Diagnóstico de Constelaciones en Demostrador FPGA Nexys 2',
  },
  {
    campo: 'Integrantes y Roles',
    especificacion:
      'Sergio Rago — Rol integral (Modalidad Individual): Arquitectura Agéntica, Lógica de Control RF/FPGA, Modelado de Datos y Gobernanza de Tokens/Cómputo',
  },
  {
    campo: 'Área / Dominio de Aplicación',
    especificacion:
      'Telecomunicaciones Digitales, Laboratorio de Radiofrecuencia (RF) Analógica/Mixta y Electrónica Reconfigurable (FPGA)',
  },
  {
    campo: 'Organización Destinataria',
    especificacion:
      'Laboratorio de Comunicaciones y Telemetría de CITEDEF (Personal técnico, ingenieros y pasantes operando el Demostrador FPGA Spartan-3E + Cadena Analog Devices + Chasis 3D)',
  },
];

export const ABSTRACT_TEXT =
  'En el Laboratorio de Comunicaciones y Telemetría de CITEDEF, la puesta en marcha de moduladores IQ basados en FPGA (Digilent Nexys 2 Spartan-3E) y cadena RF discreta (AD9761, ADF4360-1 y AD8349 sobre rack 3D) presenta fallas no lineales: registros SPI de 24 bits erróneos impiden el enganche del PLL, errores de sincronismo en IQWR/IQRESET intercambian canales I/Q y desbalances analógicos deforman constelaciones 16-QAM. Los scripts lineales y prompts monolíticos fracasan al alucinar latches hexadecimales e ingresar en bucles sin validar hojas de datos. RF-CoPilot propone una arquitectura multiagente Spec-Driven que asiste al operador en la síntesis verificada de registros SPI y diagnóstico I/Q. El grafo desacopla un Supervisor/Router de tres Workers con herramientas tipadas, auditados por un Critic contra datasheets en pgvector. Con corte firme en 3 iteraciones, presupuesto acotado a 21.940 tokens (Hard Cap 25.000), auditoría en PostgreSQL y compuerta Human-in-the-Loop obligatoria, evita escrituras inseguras en hardware. Además, mediante QLoRA (4-bit), alineación DPO, poda de vocabulario multilingüe y exportación GGUF Q4_K_M en Ollama CPU (0% GPU, ~1.9 GB RAM), los SLMs especializados corren 100% offline en notebooks de bajos recursos con soberanía total de datos.';

export const MERMAID_GRAPH_CODE = `stateDiagram-v2
    [*] --> Ingress_SLM: Consulta / Telemetría de Laboratorio
    Ingress_SLM --> Supervisor_Router: Contexto normalizado (JSON)

    state Supervisor_Router {
        [*] --> Planificar_Subtarea
    }

    Supervisor_Router --> Worker_SPI_PLL: Configurar ADF4360-1 (Registros 24-bit)
    Supervisor_Router --> Worker_IQ_Diag: Analizar Constelación / AD9761-AD8349
    Supervisor_Router --> Worker_VHDL_Timing: Validar Divisor Clock / IQWR-IQRESET

    Worker_SPI_PLL --> Tool_Sandbox: calc_adf4360_latches() + RAG Datasheet
    Worker_IQ_Diag --> Tool_Sandbox: diagnose_iq_impairment() + RAG Errata
    Worker_VHDL_Timing --> Tool_Sandbox: check_spartan3e_timing()

    Tool_Sandbox --> Critic_Evaluator: Evidencia estructurada + Citas

    Critic_Evaluator --> Supervisor_Router: REVISE [iter < 3 & hash_nuevo]
    Critic_Evaluator --> Hard_Stop_Escalation: HARD_STOP [iter >= 3 o bucle/presupuesto]
    Critic_Evaluator --> HITL_Hardware_Gate: APPROVE [Cero violaciones de datasheet]

    HITL_Hardware_Gate --> Audit_DWH_Commit: Operador confirma escritura SPI/JTAG
    HITL_Hardware_Gate --> Supervisor_Router: Operador rechaza / ajusta parámetros
    Hard_Stop_Escalation --> Audit_DWH_Commit: Registro de escalamiento a Jefe de Laboratorio
    Audit_DWH_Commit --> [*]`;

export const GRAPH_NODES: GraphNodeSpec[] = [
  {
    id: 'Supervisor_Router',
    label: 'Supervisor / Router',
    roleType: 'Control',
    modelTier: 'Tier 1 · Qwen2.5-3B GGUF + lora_rf_router (Ollama CPU)',
    maxLatencyMs: 220,
    maxTokensOut: 450,
    responsabilidad:
      'Interpreta la falla o requerimiento del operador técnico (ej. frecuencia LO objetivo, esquema QPSK/16-QAM o captura EVM), planifica la secuencia mínima de subtareas y enruta al Worker especialista correspondiente controlando el presupuesto restante.',
    limitesAccion:
      'Prohibido calcular registros hexadecimales o emitir diagnósticos RF por cuenta propia. Solo emite un objeto de enrutamiento JSON validado.',
    tools: ['get_session_budget()', 'read_working_memory()'],
    contractName: 'SupervisorPlanSchema',
    contractSample: `{
  "intent": "SPI_PLL_CONFIG | IQ_DIAGNOSIS | VHDL_TIMING",
  "target_worker": "Worker_SPI_PLL",
  "objective": "Calcular R, Control y N Latch para f_LO = 2450 MHz con f_REF = 10 MHz",
  "iteration": 1,
  "remaining_token_budget": 20850
}`,
  },
  {
    id: 'Worker_SPI_PLL',
    label: 'Worker SPI / PLL (ADF4360-1)',
    roleType: 'Especialista',
    modelTier: 'Tier 2 · Qwen2.5-3B + lora_spi_iq_diag / Flash',
    maxLatencyMs: 950,
    maxTokensOut: 900,
    responsabilidad:
      'Invoca la herramienta determinística de cálculo de contadores R, A, B y preescaler P del ADF4360-1, consulta límites de banda VCO y corriente de bomba de carga en RAG (pgvector) y genera los 3 latches de 24 bits listos para el módulo SPI de la Nexys 2.',
    limitesAccion:
      'No puede inventar palabras de 24 bits sin ejecutar calc_adf4360_latches(). No tiene permiso de escritura directa sobre puerto JTAG/SPI físico.',
    tools: ['calc_adf4360_latches()', 'rag_query_datasheet(chip="ADF4360-1")'],
    contractName: 'Tool_Calculate_ADF4360_Registers',
    contractSample: `{
  "inputs": {
    "f_ref_mhz": 10.0,
    "f_lo_target_mhz": 2450.0,
    "pfd_spacing_khz": 250,
    "prescaler_p": "16/17",
    "cp_current_ma": 1.25
  },
  "outputs": {
    "r_latch_hex": "0x3000A1",
    "control_latch_hex": "0x4FE100",
    "n_latch_hex": "0x026422",
    "f_pfd_actual_khz": 250.0,
    "a_counter": 8,
    "b_counter": 612,
    "n_total": 9800,
    "constraint_a_lt_b_ok": true,
    "vco_band_status": "WITHIN_SPEC"
  }
}`,
  },
  {
    id: 'Worker_IQ_Diag',
    label: 'Worker Constelación I/Q (AD9761 / AD8349)',
    roleType: 'Especialista',
    modelTier: 'Tier 2 · Qwen2.5-3B + lora_spi_iq_diag / Flash',
    maxLatencyMs: 1100,
    maxTokensOut: 1000,
    responsabilidad:
      'Diagnostica anomalías medidas en analizador de espectro u osciloscopio (fuga de portadora LO, desbalance de amplitud I/Q, error de cuadratura o recorte en el DAC AD9761) y propone ajustes precisos de offset digital o calibración analógica en el AD8349.',
    limitesAccion:
      'Debe basar cada hipótesis en métricas numéricas ingresadas (EVM%, dBc de fuga LO, razón I/Q) y citas verificadas del datasheet AD9761/AD8349.',
    tools: ['diagnose_iq_impairment()', 'rag_query_datasheet(chip="AD9761|AD8349")'],
    contractName: 'Tool_Diagnose_IQ_Constellation',
    contractSample: `{
  "inputs": {
    "modulation": "16-QAM",
    "evm_percent": 14.8,
    "lo_leakage_dbc": -22.5,
    "iq_gain_imbalance_db": 0.4,
    "quadrature_phase_err_deg": 7.2
  },
  "outputs": {
    "primary_fault": "LO_FEEDTHROUGH_AND_AD8349_PHASE_IMBALANCE",
    "root_causes": [
      "Fuga LO (-22.5 dBc > umbral -35 dBc): Offset DC residual en entradas I/Q del AD8349",
      "Error de cuadratura 7.2 deg: Desbalance de fase en etapa analógica I/Q hacia el AD8349 (o tabla NCO)"
    ],
    "recommended_actions": [
      "Aplicar compensación DC digital de -18 LSB en bus I en bloque VHDL",
      "Verificar simetría diferencial analógica I/Q en AD8349 y validar sincronismo IQWR/IQRESET en Nexys 2"
    ]
  }
}`,
  },
  {
    id: 'Worker_VHDL_Timing',
    label: 'Worker Timing VHDL (Nexys 2 Spartan-3E)',
    roleType: 'Especialista',
    modelTier: 'Tier 2 · Qwen2.5-3B + lora_spi_iq_diag / Flash',
    maxLatencyMs: 900,
    maxTokensOut: 850,
    responsabilidad:
      'Verifica la relación entre el reloj maestro de 50 MHz de la Digilent Nexys 2, el divisor de tasa de baudios configurable, el factor de sobremuestreo (OSR) del NCO y los tiempos de setup/hold exigidos por el bus multiplexado de 10 bits del AD9761.',
    limitesAccion:
      'No genera bitstreams completos ni modifica archivos sin revisión; solo emite restricciones UCF/DCM verificadas y parámetros de divisor.',
    tools: ['check_spartan3e_timing()', 'query_vhdl_constraints()'],
    contractName: 'Tool_Verify_FPGA_Clocking',
    contractSample: `{
  "f_clk_nexys2_mhz": 50.0,
  "target_baud_ksps": 500.0,
  "oversampling_ratio": 10,
  "dac_update_mhz": 5.0,
  "iqwr_setup_ns": 2.0,
  "timing_margin_ns": 18.0,
  "status": "TIMING_MET"
}`,
  },
  {
    id: 'Critic_Evaluator',
    label: 'Critic / Evaluador',
    roleType: 'Auditoría',
    modelTier: 'Tier 3 · Reasoning / lora_critic_audit (DPO)',
    maxLatencyMs: 1800,
    maxTokensOut: 700,
    responsabilidad:
      'Audita la salida del Worker contra una rúbrica física y lógica estricta: valida que f_PFD <= 8 MHz, A < B en ADF4360-1, que la potencia recomendada en AD8349 no sature la etapa de entrada (-10 dBm máx.) y que existan citas documentales.',
    limitesAccion:
      'No ejecuta herramientas externas ni interactúa directo con el operador. Emite veredicto ternario estricto: APPROVE, REVISE o ESCALATE_HITL.',
    tools: ['verify_state_hash()', 'validate_datasheet_bounds()'],
    contractName: 'CriticAuditSchema',
    contractSample: `{
  "verdict": "REVISE | APPROVE | ESCALATE_HITL",
  "iteration_count": 1,
  "violations": [],
  "physical_safety_passed": true,
  "datasheet_citations": ["ADF4360-1 Rev.D p.14-18", "AD9761 Rev.B p.7"],
  "feedback_for_worker": "Cálculo SPI válido y dentro de banda VCO. Listo para aprobación HITL."
}`,
  },
  {
    id: 'HITL_Hardware_Gate',
    label: 'Human-in-the-Loop Gate',
    roleType: 'Compuerta',
    modelTier: 'Operador Humano (Técnico / Ingeniero RF)',
    maxLatencyMs: 0,
    maxTokensOut: 0,
    responsabilidad:
      'Compuerta obligatoria previa a cualquier efecto irreversible sobre el hardware físico: programación SPI del ADF4360-1, actualización de registros de ganancia/frecuencia en el banco o re-flasheo de bitstream en la FPGA Nexys 2.',
    limitesAccion:
      'El sistema queda suspendido en estado CHECKPOINT_WAIT hasta recibir firma explícita (confirmación booleana + ID de operador) registrada en PostgreSQL.',
    tools: ['commit_hitl_approval()'],
    contractName: 'HITL_HardwareWriteGate',
    contractSample: `{
  "checkpoint_id": "chk_2026_11_22_0042",
  "proposed_action": "WRITE_SPI_LATCHES_ADF4360",
  "payload_hex": ["0x3000A1", "0x4FE100", "0x026422"],
  "approved_by": "sergio.rago@citedef.gob.ar",
  "approval_status": "CONFIRMED",
  "timestamp_utc": "2026-11-22T15:32:10Z"
}`,
  },
  {
    id: 'Hard_Stop_Escalation',
    label: 'Hard Stop / Circuit Breaker',
    roleType: 'Seguridad',
    modelTier: 'Determinístico (Sin LLM)',
    maxLatencyMs: 15,
    maxTokensOut: 120,
    responsabilidad:
      'Se activa automáticamente al alcanzar k_max = 3 rechazos del Critic, detectar hash SHA-256 repetido en llamadas a herramientas (bucle de disculpas) o agotar el techo de 25.000 tokens. Congela la sesión y deriva el diagnóstico parcial al responsable de laboratorio.',
    limitesAccion:
      'Cancela toda re-invocación de LLM en la sesión actual y persiste la traza completa en el DWH para revisión humana.',
    tools: ['persist_escalation_ticket()'],
    contractName: 'HardStopEventSchema',
    contractSample: `{
  "trigger": "MAX_CRITIC_RETRIES_EXCEEDED",
  "iterations_executed": 3,
  "tokens_consumed": 21450,
  "action": "HALT_GRAPH_AND_ESCALATE_TO_LAB_LEAD"
}`,
  },
];

export const MEMORY_SQL_DDL = `-- 1. Extensión Vectorial (Memoria Episódica / Semántica - RAG)
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE rf_datasheet_chunks (
    chunk_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    component       VARCHAR(32) NOT NULL, -- 'ADF4360-1' | 'AD9761' | 'AD8349' | 'NEXYS2'
    doc_revision    VARCHAR(24) NOT NULL,
    section_ref     VARCHAR(64) NOT NULL,
    content         TEXT NOT NULL,
    embedding       VECTOR(768) NOT NULL,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rf_chunks_hnsw
    ON rf_datasheet_chunks USING hnsw (embedding vector_cosine_ops);

-- 2. Memoria Transaccional / Hechos (Auditoría Inmutable DWH)
CREATE TABLE lab_sessions (
    session_id      UUID PRIMARY KEY,
    operator_id     VARCHAR(64) NOT NULL,
    modulation      VARCHAR(16) NOT NULL, -- 'BPSK' | 'QPSK' | '8-PSK' | '16-QAM'
    target_lo_mhz   NUMERIC(10, 4) NOT NULL,
    total_tokens    INTEGER NOT NULL DEFAULT 0,
    status          VARCHAR(24) NOT NULL, -- 'COMPLETED' | 'HARD_STOP' | 'ABORTED'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE spi_register_audits (
    audit_id        BIGSERIAL PRIMARY KEY,
    session_id      UUID NOT NULL REFERENCES lab_sessions(session_id),
    iteration_num   SMALLINT NOT NULL CHECK (iteration_num BETWEEN 1 AND 3),
    r_latch_hex     CHAR(8) NOT NULL,
    ctrl_latch_hex  CHAR(8) NOT NULL,
    n_latch_hex     CHAR(8) NOT NULL,
    critic_verdict  VARCHAR(16) NOT NULL, -- 'APPROVE' | 'REVISE' | 'ESCALATE_HITL'
    hitl_approved   BOOLEAN NOT NULL DEFAULT FALSE,
    approved_by     VARCHAR(64),
    state_hash      CHAR(64) NOT NULL,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);`;

export const WORKING_STATE_JSON = `{
  "session_id": "sess_rf_9842",
  "hardware_profile": {
    "fpga": "Digilent Nexys 2 (XC3S500E)",
    "dac": "AD9761 Dual 10-bit",
    "pll": "ADF4360-1 (LO 2.4 GHz)",
    "modulator": "AD8349 IQ-to-RF"
  },
  "iteration_count": 1,
  "max_iterations": 3,
  "token_budget_cap": 25000,
  "tokens_used": 6420,
  "recent_tool_hashes": ["9f86d081884c7d659a2feaa0c55ad015"],
  "extracted_measurements": {
    "f_lo_target_mhz": 2450.0,
    "evm_percent": 14.8,
    "lo_leakage_dbc": -22.5
  },
  "pending_hitl_payload": null
}`;

export const DRY_RUN_SCENARIOS: DryRunScenario[] = [
  {
    id: 'pll_unlock',
    title: 'Caso 1 · PLL ADF4360-1 sin Lock en 2.45 GHz (Auto-corrección por Critic)',
    studentPrompt:
      'Configuré el ADF4360-1 para 2450 MHz con cristal de 10 MHz, pero el pin MUXOUT queda en 0V y no engancha el lazo.',
    hardwareContext: 'FPGA Nexys 2 · Ctrl SPI · ADF4360-1 · f_REF = 10 MHz',
    outcome: 'Resuelto en Iteración 2 · Aprobado por Critic y confirmado vía HITL Gate',
    steps: [
      {
        step: 1,
        node: 'Supervisor_Router',
        tier: 'Tier 1 · SLM (165 ms)',
        action: 'Clasifica falla de enganche PLL y deriva a Worker_SPI_PLL con presupuesto 25.000 tokens.',
        payloadSummary: 'intent="SPI_PLL_CONFIG", target="Worker_SPI_PLL", iter=1',
        verdict: 'ROUTE_OK',
        tokensIn: 680,
        tokensOut: 210,
        cumulativeTokens: 890,
      },
      {
        step: 2,
        node: 'Worker_SPI_PLL',
        tier: 'Tier 2 · Ejecución + Tools (840 ms)',
        action: 'Ejecuta calc_adf4360_latches() con R=1 (f_PFD=10 MHz) y busca errata de banda VCO en pgvector.',
        payloadSummary: 'R=0x300005, Ctrl=0x4FE100, N=0x000F52 (f_PFD = 10 MHz > límite 8 MHz)',
        verdict: 'TOOL_EXECUTED',
        tokensIn: 2100,
        tokensOut: 690,
        cumulativeTokens: 3680,
      },
      {
        step: 3,
        node: 'Critic_Evaluator',
        tier: 'Tier 3 · Reasoning (1420 ms)',
        action: 'Detecta violación crítica de hoja de datos: f_PFD = 10 MHz excede el máximo de 8 MHz y orden de carga SPI incorrecto.',
        payloadSummary: 'verdict="REVISE", violation="f_PFD_EXCEEDS_8MHZ + LOAD_SEQUENCE_R_CTRL_N"',
        verdict: 'REVISE (Iter 1)',
        tokensIn: 1750,
        tokensOut: 420,
        cumulativeTokens: 5850,
      },
      {
        step: 4,
        node: 'Worker_SPI_PLL',
        tier: 'Tier 2 · Ejecución + Tools (790 ms)',
        action: 'Recalcula con R=40 (f_PFD = 250 kHz), P=16/17, B=612, A=8 (N=9800) y secuencia R -> Control -> N (espera 15 ms).',
        payloadSummary: 'R=0x3000A1, Ctrl=0x4FE100, N=0x026422 (f_PFD = 250 kHz, f_LO = 2450.0 MHz, A < B OK)',
        verdict: 'TOOL_EXECUTED',
        tokensIn: 2250,
        tokensOut: 720,
        cumulativeTokens: 8820,
      },
      {
        step: 5,
        node: 'Critic_Evaluator',
        tier: 'Tier 3 · Reasoning (1180 ms)',
        action: 'Verifica cumplimiento 100% contra datasheet ADF4360-1 Rev.D (p. 14–18) y habilita compuerta HITL.',
        payloadSummary: 'verdict="APPROVE", physical_safety_passed=true',
        verdict: 'APPROVE (Iter 2)',
        tokensIn: 1810,
        tokensOut: 340,
        cumulativeTokens: 10970,
      },
      {
        step: 6,
        node: 'HITL_Hardware_Gate',
        tier: 'Operador Humano + PostgreSQL',
        action: 'Operador confirma secuencia de 3 palabras de 24 bits en módulo SPI de Nexys 2; queda auditado en DWH.',
        payloadSummary: 'approved_by="sergio.rago@citedef.gob.ar", status="CONFIRMED", total_tokens=10970 (43.8% del cap)',
        verdict: 'COMMIT_DWH',
        tokensIn: 0,
        tokensOut: 0,
        cumulativeTokens: 10970,
      },
    ],
  },
  {
    id: 'iq_constellation',
    title: 'Caso 2 · Constelación 16-QAM deformada y fuga LO (Escalamiento tras Hard-Stop k=3)',
    studentPrompt:
      'En 16-QAM veo los 16 puntos colapsados en 4 clusters y un pico enorme en la portadora central en el analizador.',
    hardwareContext: 'Nexys 2 -> Bus I/Q -> AD9761 -> AD8349 (2.4 GHz)',
    outcome: 'Falla física detectada; tras 3 rechazos del Critic sin medición V_IQ válida, dispara Hard-Stop y escala a Jefe de Laboratorio',
    steps: [
      {
        step: 1,
        node: 'Supervisor_Router',
        tier: 'Tier 1 · SLM (150 ms)',
        action: 'Extrae síntomas (colapso 16->4 y pico portadora) y deriva a Worker_IQ_Diag.',
        payloadSummary: 'intent="IQ_DIAGNOSIS", target="Worker_IQ_Diag", iter=1',
        verdict: 'ROUTE_OK',
        tokensIn: 620,
        tokensOut: 195,
        cumulativeTokens: 815,
      },
      {
        step: 2,
        node: 'Worker_IQ_Diag',
        tier: 'Tier 2 · Ejecución + Tools (980 ms)',
        action: 'Iteración 1: Diagnostica posible saturación en AD9761 o falla de multiplexado IQWR y fuga DC en AD8349.',
        payloadSummary: 'fault="IQWR_STUCK_OR_Q_PATH_OPEN", lo_leakage=-12 dBc',
        verdict: 'TOOL_EXECUTED',
        tokensIn: 2400,
        tokensOut: 780,
        cumulativeTokens: 3995,
      },
      {
        step: 3,
        node: 'Critic_Evaluator',
        tier: 'Tier 3 · Reasoning (1350 ms)',
        action: 'Rechaza propuesta de subir ganancia en AD8349 sin verificar primero señal IQWR en osciloscopio.',
        payloadSummary: 'verdict="REVISE", violation="UNVERIFIED_IQWR_PIN_STATE"',
        verdict: 'REVISE (Iter 1)',
        tokensIn: 1890,
        tokensOut: 380,
        cumulativeTokens: 6265,
      },
      {
        step: 4,
        node: 'Worker_VHDL_Timing',
        tier: 'Tier 2 · Ejecución + Tools (860 ms)',
        action: 'Iteración 2: Verifica divisor 50 MHz en Nexys 2 y propone ajuste de fase de reloj DAC sin lectura diferencial V_IQ.',
        payloadSummary: 'timing_status="MARGIN_OK", missing="V_IQ_DIFF_MEASUREMENT"',
        verdict: 'TOOL_EXECUTED',
        tokensIn: 2510,
        tokensOut: 740,
        cumulativeTokens: 9515,
      },
      {
        step: 5,
        node: 'Critic_Evaluator',
        tier: 'Tier 3 · Reasoning (1240 ms)',
        action: 'Rechaza Iteración 2: el timing VHDL está dentro de margen, persiste anomalía física en canal analógico Q.',
        payloadSummary: 'verdict="REVISE", violation="MISSING_ANALOG_VOLTAGE_READING"',
        verdict: 'REVISE (Iter 2)',
        tokensIn: 1950,
        tokensOut: 390,
        cumulativeTokens: 11855,
      },
      {
        step: 6,
        node: 'Worker_IQ_Diag',
        tier: 'Tier 2 · Ejecución + Tools (910 ms)',
        action: 'Iteración 3: Reintenta diagnóstico de offset DC en AD8349 solicitando lectura en pines IOUTA/IOUTB del AD9761.',
        payloadSummary: 'fault="SUSPECTED_OPEN_Q_BALUN_OR_SOLDER", needs_probe=true',
        verdict: 'TOOL_EXECUTED',
        tokensIn: 2480,
        tokensOut: 710,
        cumulativeTokens: 15045,
      },
      {
        step: 7,
        node: 'Critic_Evaluator',
        tier: 'Tier 3 · Reasoning (1290 ms)',
        action: 'Iteración 3 sin evidencia física de sonda en IOUTA/IOUTB: alcanza k_max = 3 y activa Circuit Breaker.',
        payloadSummary: 'verdict="ESCALATE_HITL", reason="ITER_LIMIT_REACHED (k=3)"',
        verdict: 'HARD_STOP (k=3)',
        tokensIn: 2050,
        tokensOut: 380,
        cumulativeTokens: 17475,
      },
      {
        step: 8,
        node: 'Hard_Stop_Escalation',
        tier: 'Determinístico (12 ms)',
        action: 'Corta ejecución LLM, guarda traza en PostgreSQL y solicita inspección física de soldadura/cables coaxiales.',
        payloadSummary: 'ticket="ESC-IQ-019", tokens_saved="7.525 bajo cap"',
        verdict: 'ESCALATED',
        tokensIn: 0,
        tokensOut: 0,
        cumulativeTokens: 17475,
      },
    ],
  },
];

export const METAMORFOSIS_FASES = [
  {
    fase: '1. Idea Agéntica Inicial (Entrega 1 rechazada)',
    evolucion:
      'En la primera versión (2 páginas), el equipo planteó el demostrador exclusivamente como un proyecto de hardware (FPGA Nexys 2 + AD9761 + ADF4360-1 + AD8349 + Rack 3D) nombrando de forma declarativa a tres roles humanos/disciplinares ("Agente DSP/VHDL", "Agente RF", "Agente CAD 3D") sin grafo de software, herramientas tipadas, memoria ni presupuesto de tokens.',
  },
  {
    fase: '2. Crisis de Contexto y Alucinación (Prototipo Monolítico)',
    evolucion:
      'Al intentar convertir la asistencia de laboratorio en un único súper-agente con un prompt monolítico sobre los PDFs de Analog Devices, el modelo alucinaba palabras SPI de 24 bits con f_PFD > 8 MHz, mezclaba registros de control del ADF4360-1 y entraba en bucles de disculpas vacías cuando la constelación 16-QAM seguía deformada.',
  },
  {
    fase: '3. Reestructuración Modular Humana (Seguimiento de Feedback)',
    evolucion:
      'Atendiendo la devolución del Prof. Ariel, se reemplazó el enfoque hardware-céntrico por un sistema multiagente de software para asistencia de laboratorio: se desacopló la aritmética entera de PLL/FPGA hacia herramientas determinísticas con esquemas JSON estrictos, se indexaron hojas de datos en pgvector y se impuso un Critic independiente.',
  },
  {
    fase: '4. Topología Definitiva Validada (RF-CoPilot)',
    evolucion:
      'Grafo determinístico de estados con Supervisor SLM de bajo costo, 3 Workers especializados con herramientas tipadas de solo-lectura/cálculo, Critic Tier-3 con corte firme en k=3 iteraciones + detector SHA-256 de bucles, auditoría inmutable en PostgreSQL y compuerta HITL obligatoria antes de tocar el hardware.',
  },
  {
    fase: '5. Soberanía Edge y Optimización para Notebook CPU (QLoRA + GGUF)',
    evolucion:
      'Se integró el pipeline de Clase 7: entrenamiento QLoRA (4-bit NF4) en T4 gratuita con Unsloth, 1 modelo base Qwen2.5-3B + 3 adaptadores LoRA livianos (~38 MB) alineados con DPO, poda de vocabulario (descarte CJK/árabe/cirílico) y exportación GGUF Q4_K_M en Ollama CPU (num_gpu=0, ~1.9 GB RAM) para correr 100% local en notebook de bajos recursos.',
  },
];

export const RUBRICA_EVALUACION = [
  {
    criterio: 'Justificación de Autonomía Agéntica',
    peso: '20%',
    estandar:
      'Argumentación sólida de por qué se requiere un grafo agéntico y no un flujo determinístico.',
    evidencia:
      'Sección 1.1 y 1.2: Análisis de no linealidad entre contadores PLL (R, A, B, P), timing multiplexado AD9761 y distorsiones IQ en AD8349; reglas físicas de seguridad RF.',
  },
  {
    criterio: 'Topología de Agentes y Control de Flujo',
    peso: '30%',
    estandar:
      'Grafo de estados completo, con roles nítidos, tools definidas y puertas de corte.',
    evidencia:
      'Sección 2: Diagrama Mermaid completo + Mapa interactivo de 7 nodos, separación Supervisor/Workers/Critic/HITL y 5 contratos JSON tipados.',
  },
  {
    criterio: 'Arquitectura de Memoria y Presupuesto',
    peso: '25%',
    estandar:
      'Gestión de memoria a corto/largo plazo y cálculo estricto de consumo de tokens.',
    evidencia:
      'Sección 3 y 4: Esquema híbrido (Working State, pgvector HNSW sobre datasheets, DDL PostgreSQL inmutable), fórmula Worst-Case (21.940 tokens; Hard Cap 25.000), Hard-Stop k=3 y Model Tiering.',
  },
  {
    criterio: 'Metamorfosis y Trazabilidad de Co-Work',
    peso: '25%',
    estandar:
      'Evidencia de resolución de cuellos de botella y diseño colaborativo humano-IA.',
    evidencia:
      'Sección 5: Crónica transparente del rediseño desde la Entrega 1 hardware-céntrica hasta RF-CoPilot, eliminando alucinaciones de latches SPI y bucles en 16-QAM.',
  },
];
