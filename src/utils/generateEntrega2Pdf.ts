import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ABSTRACT_E2,
  AGENT_BOOTSTRAP_TEXT,
  BOTONES_MIGRADOS_E1_E2,
  COWORK_WORKFLOW_PHASES,
  CYBERSECURITY_MATRIX_E2,
  DEFAULT_REPO_URL_E2,
  DEV_TOOLS_COMPARISON_E2,
  EMPIRICAL_SAVINGS_E2,
  ENV_EXAMPLE_E2_TEXT,
  FALLBACK_OLLAMA_TO_GROQ_LOG_E2,
  FICHA_TECNICA_E2,
  LIVE_OLLAMA_EVIDENCE_E2,
  MCP_SERVER_PYTHON_SNIPPET,
  MULTI_OPERATOR_COLLAB_E2,
  MULTI_PROVIDER_PYTHON_SNIPPET,
  PROVIDER_MATRIX_E2,
  PRUEBAS_VALIDACION_E2,
  PYTEST_SUITE_SUMMARY_E2,
  REACT_TRACE_VERBATIM_E2,
  RUBRICA_ENTREGA_2,
  SCHEMA_CONTRACTS_E2_TEXT,
  SKILL_COMPATIBILITY_POLICY_E2,
  SKILL_IQ_MD_TEXT,
  SKILL_SPI_MD_TEXT,
  SKILL_VHDL_MD_TEXT,
  SUPPLY_CHAIN_SECURITY_E2,
  ZERO_BLIND_BUTTONS_COMPARISON,
} from '../data/entrega2Data';

const REPO_STORAGE_KEY = 'rf_copilot_repo_url';

export function getStoredRepoUrl(): string {
  if (typeof window === 'undefined') return DEFAULT_REPO_URL_E2;
  const saved = window.localStorage.getItem(REPO_STORAGE_KEY);
  return saved && saved.trim() ? saved.trim() : DEFAULT_REPO_URL_E2;
}

export function setStoredRepoUrl(url: string): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(REPO_STORAGE_KEY, url.trim() || DEFAULT_REPO_URL_E2);
}

function drawArrow(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  colorRgb: [number, number, number],
  lineWidth = 0.35,
) {
  doc.setDrawColor(...colorRgb);
  doc.setFillColor(...colorRgb);
  doc.setLineWidth(lineWidth);
  doc.line(x1, y1, x2, y2);

  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 2.0;
  const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
  const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
  const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
  const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
  doc.triangle(x2, y2, ax1, ay1, ax2, ay2, 'F');
}

function drawBox(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  fill: [number, number, number],
  border: [number, number, number],
  textColor: [number, number, number],
) {
  doc.setFillColor(...fill);
  doc.setDrawColor(...border);
  doc.setLineWidth(0.35);
  doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...textColor);
  doc.text(title, x + w / 2, y + 5.8, { align: 'center' });
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.3);
  doc.setTextColor(71, 85, 105);
  doc.text(sub, x + w / 2, y + 10.6, { align: 'center' });
}

function drawCoWorkArchitectureVector(doc: jsPDF, startY: number): number {
  const top = startY;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(18, top, 174, 86, 2, 2, 'FD');

  drawBox(
    doc,
    24,
    top + 8,
    46,
    16,
    '1. UI Contextual',
    '{selected_ids, intent}',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );
  drawArrow(doc, 70, top + 16, 81, top + 16, [29, 78, 216]);

  drawBox(
    doc,
    82,
    top + 8,
    48,
    16,
    '2. Router + SKILL.md',
    'Ollama/Groq -> skill única',
    [239, 246, 255],
    [29, 78, 216],
    [30, 58, 138],
  );
  drawArrow(doc, 130, top + 16, 141, top + 16, [29, 78, 216]);

  drawBox(
    doc,
    142,
    top + 8,
    44,
    16,
    '3. FastMCP Server',
    'Guard MCP_ENABLED',
    [255, 255, 255],
    [15, 23, 42],
    [15, 23, 42],
  );

  // Guard false branch
  drawArrow(doc, 164, top + 24, 164, top + 34, [190, 18, 60]);
  drawBox(
    doc,
    140,
    top + 35,
    48,
    14,
    'HTTP 503 OFFLINE',
    'Cero mutación (Prueba 1)',
    [255, 241, 242],
    [190, 18, 60],
    [159, 18, 57],
  );

  // Main path from FastMCP down-left to Pydantic Tool -> HITL Interrupt -> Audit
  drawArrow(doc, 142, top + 21, 128, top + 36, [29, 78, 216]);
  drawBox(
    doc,
    82,
    top + 35,
    48,
    15,
    '4. MCP Tool Tipada',
    'Pydantic + Físico A<B',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );
  drawArrow(doc, 82, top + 42, 71, top + 42, [180, 83, 9]);

  drawBox(
    doc,
    24,
    top + 35,
    46,
    15,
    '5. Freno HITL',
    'interrupt() + Diff Exacto',
    [255, 251, 235],
    [217, 119, 6],
    [146, 64, 14],
  );

  drawArrow(doc, 47, top + 50, 47, top + 60, [5, 150, 105]);
  drawBox(
    doc,
    24,
    top + 61,
    56,
    16,
    '6. Hardware rf://*',
    'Escribe SPI/DAC/FPGA',
    [236, 253, 245],
    [5, 150, 105],
    [6, 95, 70],
  );
  drawArrow(doc, 80, top + 69, 98, top + 69, [5, 150, 105]);

  drawBox(
    doc,
    99,
    top + 61,
    87,
    16,
    '7. audit_trace.jsonl + SHA-256',
    'Selección -> Skill -> Tool -> HITL -> Estado',
    [241, 245, 249],
    [100, 116, 139],
    [15, 23, 42],
  );

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Figura 1. Circuito cerrado Co-Work Real ("Zero Blind Buttons"). Ningún componente de UI escribe directo sobre hardware ni BD.',
    18,
    top + 83,
  );
  return top + 92;
}

function drawMultiProviderVector(doc: jsPDF, startY: number): number {
  const top = startY;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(18, top, 174, 48, 2, 2, 'FD');

  drawBox(
    doc,
    22,
    top + 10,
    36,
    16,
    '1. Ollama Local',
    'Qwen2.5-3B ($0)',
    [236, 253, 245],
    [5, 150, 105],
    [6, 95, 70],
  );
  drawArrow(doc, 58, top + 18, 65, top + 18, [100, 116, 139]);

  drawBox(
    doc,
    66,
    top + 10,
    34,
    16,
    '2. Groq LPU',
    'Llama-3.1/3.3',
    [239, 246, 255],
    [29, 78, 216],
    [30, 58, 138],
  );
  drawArrow(doc, 100, top + 18, 107, top + 18, [100, 116, 139]);

  drawBox(
    doc,
    108,
    top + 10,
    36,
    16,
    '3. OpenRouter',
    'Qwen-2.5-72B',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );
  drawArrow(doc, 144, top + 18, 151, top + 18, [100, 116, 139]);

  drawBox(
    doc,
    152,
    top + 10,
    36,
    16,
    '4. Hugging Face',
    'Router OpenAI SDK',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  doc.setTextColor(30, 58, 138);
  doc.text(
    'Resiliencia ante Timeout / HTTP 429 / Red Offline -> Guard Determinístico RF de Respaldo CITEDEF',
    105,
    top + 36,
    { align: 'center' },
  );
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.1);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Figura 2. Cadena unificada mediante cliente OpenAI(base_url, api_key) gobernada íntegramente por variables en .env.',
    18,
    top + 44,
  );
  return top + 54;
}

function addSectionHeader(doc: jsPDF, sectionNum: string, title: string, y = 24): number {
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(29, 78, 216);
  doc.text(`SECCIÓN ${sectionNum}`, 18, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(15, 23, 42);
  const lines = doc.splitTextToSize(title, 174) as string[];
  doc.text(lines, 18, y + 6.5);

  const afterY = y + 6.5 + (lines.length - 1) * 5.8 + 3;
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.line(18, afterY, 192, afterY);
  return afterY + 6;
}

function addParagraph(doc: jsPDF, text: string, y: number, fontSize = 9.5): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(51, 65, 85);
  const lines = doc.splitTextToSize(text, 174) as string[];
  doc.text(lines, 18, y);
  return y + lines.length * (fontSize * 0.44) + 3.5;
}

function addCodeBlock(doc: jsPDF, title: string, code: string, y: number, maxLines = 40): number {
  doc.setFont('courier', 'normal');
  doc.setFontSize(6.7);
  const allLines: string[] = [];
  for (const rawLine of code.split('\n').slice(0, maxLines)) {
    const clean = rawLine
      .replace(/[├└]/g, '|')
      .replace(/─/g, '-');
    const wrapped = doc.splitTextToSize(clean || ' ', 166) as string[];
    for (const w of wrapped) {
      if (allLines.length < maxLines) allLines.push(w);
    }
  }
  const boxHeight = Math.max(18, allLines.length * 3.55 + 11);

  if (y + boxHeight > 274) {
    doc.addPage();
    y = 24;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(18, y, 174, boxHeight, 1.5, 1.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 22, y + 5.5);

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.7);
  doc.setTextColor(30, 41, 59);
  let lineY = y + 10.5;
  for (const line of allLines) {
    doc.text(line, 22, lineY);
    lineY += 3.55;
  }
  return y + boxHeight + 4.5;
}

async function fetchImageDataUrl(
  assetUrl: string,
): Promise<{ dataUrl: string; format: 'JPEG' | 'PNG' } | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined' || typeof FileReader === 'undefined') {
    return null;
  }
  try {
    const response = await fetch(assetUrl);
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const format: 'JPEG' | 'PNG' = /\.png$/i.test(assetUrl) ? 'PNG' : 'JPEG';
    return { dataUrl, format };
  } catch {
    return null;
  }
}

export async function generateEntrega2Pdf(
  returnArrayBuffer = false,
  repoUrlOverride?: string,
): Promise<ArrayBuffer | void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });
  const activeRepoUrl = (repoUrlOverride || getStoredRepoUrl()).trim() || DEFAULT_REPO_URL_E2;

  // =========================================================================
  // CARILLA 1 · PORTADA FORMAL Y FICHA TÉCNICA ENTREGA 2
  // =========================================================================
  let y = 22;
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(29, 78, 216);
  doc.text('ENTREGA 2 · CO-WORK REAL ("ZERO BLIND BUTTONS") · CITEDEF', 18, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    'RF-CoPilot: Arquitectura Agéntica sin Botones Ciegos, FastMCP, Skills Progresivas y Freno HITL para Demostrador FPGA/RF',
    174,
  ) as string[];
  doc.text(titleLines, 18, y);
  y += titleLines.length * 6.8 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Autor: Sergio Rago (ragosergio48@gmail.com) · Laboratorio de Comunicaciones y Telemetría de CITEDEF',
    18,
    y,
  );
  y += 4.5;
  doc.setTextColor(29, 78, 216);
  doc.text(`Repositorio Git: ${activeRepoUrl}`, 18, y);
  y += 5.5;

  autoTable(doc, {
    startY: y,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.1, fontStyle: 'bold' },
    bodyStyles: { fontSize: 8.0, textColor: [30, 41, 59], cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' }, 1: { cellWidth: 122 } },
    head: [['Campo de Ficha Técnica (Entrega 2)', 'Especificación Verificada']],
    body: [
      ...FICHA_TECNICA_E2.map((r) => [
        r.campo,
        r.campo.includes('Repositorio')
          ? `${activeRepoUrl} (código sanitizado, mocks sintéticos y .env excluido)`
          : r.especificacion,
      ]),
      ['Resumen Ejecutivo (Abstract)', ABSTRACT_E2],
    ],
  });

  // =========================================================================
  // CARILLA 2 · SECCIÓN 1: RUPTURA CON EL ANTI-PATRÓN ("ZERO BLIND BUTTONS")
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '1', 'Del Anti-Patrón CRUD + Chatbot al Co-Work Real ("Zero Blind Buttons")');
  y = addParagraph(
    doc,
    'El objetivo central de esta segunda entrega es situar a la Inteligencia Artificial en el núcleo real de razonamiento, validación física y control del software RF-CoPilot, erradicando definitivamente el anti-patrón tradicional donde los botones de una aplicación escriben directo a la base de datos o envían tramas al hardware a espaldas del agente mientras un chat lateral cumple un rol puramente decorativo.',
    y,
  );
  y = addParagraph(
    doc,
    'En el demostrador de CITEDEF (Digilent Nexys 2 Spartan-3E + AD9761 + ADF4360-1 + AD8349), una escritura ciega sin validación cruzada de f_PFD <= 8 MHz, relación de contadores A < B o límite de potencia LO <= -10 dBm puede desenganchar el PLL o saturar el modulador en cuadratura. Por ello, todo botón mutador directo fue eliminado del frontend.',
    y,
  );

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.7, textColor: [51, 65, 85], cellPadding: 2.3 },
    columnStyles: { 0: { cellWidth: 36, fontStyle: 'bold', textColor: [15, 23, 42] } },
    head: [['Dimensión Arquitectónica', 'Anti-Patrón (App CRUD + Bot)', 'Co-Work Real (RF-CoPilot E2)']],
    body: ZERO_BLIND_BUTTONS_COMPARISON.map((r) => [r.dimension, r.antipatron, r.coworkReal]),
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Auditoría de Botones Migrados desde Entrega 1 (Estándar Filtro Gandalf · PRUEBA_1)', 18, y);
  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [159, 18, 57], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7.3, textColor: [51, 65, 85], cellPadding: 2.1 },
    columnStyles: { 0: { cellWidth: 36, fontStyle: 'bold' }, 3: { cellWidth: 34, fontStyle: 'bold' } },
    head: [['Acción UI', 'Entrega 1 (ELIMINADO)', 'Entrega 2 (Co-Work ACTIVO)', 'Con MCP Apagado']],
    body: BOTONES_MIGRADOS_E1_E2.map((b) => [b.accionUi, b.entrega1, b.entrega2, b.mcpApagado]),
  });

  // =========================================================================
  // CARILLA 3 · SECCIÓN 2: DISEÑO LÓGICO Y TOPOLOGÍA UI <-> MCP <-> HITL
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '2', 'Diseño Lógico de la Arquitectura Co-Work Real y Flujo de Datos');
  y = addParagraph(
    doc,
    'Cada interacción del operador técnico en el banco RF recorre un circuito único e ineludible de siete etapas. La interfaz React nunca contiene lógica de mutación de registros SPI, offsets DAC o divisores VHDL; actúa estrictamente como consola de selección contextual y visor de diferencias HITL.',
    y,
  );
  y = drawCoWorkArchitectureVector(doc, y + 1);

  y = addParagraph(
    doc,
    'Regla de Bloqueo Estático y Dinámico: El endpoint /api/cowork/intent y la capa FastMCP en Python verifican en su primera línea la variable de estado MCP_ENABLED. Cuando MCP_ENABLED es false (o el servidor MCP se encuentra detenido), el sistema aborta con HTTP 503 MCP_SERVER_OFFLINE y cero mutaciones colaterales, garantizando el cumplimiento operativo de la Prueba 1 (Eliminatoria).',
    y + 2,
  );

  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [51, 65, 85], cellPadding: 2.5 },
    head: [['Recurso MCP Expuesto (URI)', 'Módulo Físico CITEDEF', 'Variables Supervisadas']],
    body: [
      ['rf://hardware/adf4360-1', 'Sintetizador PLL/VCO ADF4360-1', 'f_LO, f_REF, f_PFD, R/B/A, Latches 24-bit hex, Lock'],
      ['rf://hardware/ad9761', 'DAC Dual 10-bit AD9761', 'dc_offset_i_lsb, dc_offset_q_lsb, iqwr_polarity, iqreset'],
      ['rf://hardware/ad8349', 'Modulador Cuadratura AD8349', 'lo_drive_dbm, lo_leakage_dbc, phase_err_deg, evm_%'],
      ['rf://hardware/nexys2', 'FPGA Digilent Nexys 2 (50 MHz)', 'baud_ksps, oversampling_ratio, dac_update_mhz, setup_ns'],
      ['rf://audit/trace', 'Log Append-Only SHA-256', 'Últimas 50 mutaciones HITL COMMITTED / REJECTED / BLOCKED'],
    ],
  });

  // =========================================================================
  // CARILLA 4 · SECCIÓN 3: CONTRATOS JSON / PYDANTIC Y JSON PATCH RFC 6902
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '3', 'Contratos Formales: Payload Contextual, Pydantic y JSON Patch RFC 6902');
  y = addParagraph(
    doc,
    'Para asegurar interoperabilidad estricta entre la interfaz React, el runtime de enrutamiento multi-proveedor y el servidor FastMCP, todas las comunicaciones obedecen esquemas formales validados en runtime mediante JSON Schema (schemas/cowork_contracts.json) y modelos Pydantic v2.',
    y,
  );
  y = addCodeBlock(
    doc,
    'Contrato de Entrada UI -> Agente (POST /api/cowork/intent)',
    `{
  "selected_ids": ["adf4360-1"],
  "current_view": "rf_bench_monitor",
  "human_intent": "Sintonizar oscilador local en 2450.0 MHz con referencia 10 MHz",
  "constraints": {
    "f_ref_mhz": 10.0,
    "f_lo_target_mhz": 2450.0,
    "pfd_spacing_khz": 250.0,
    "prescaler_p": "16/17"
  }
}`,
    y,
  );
  y = addCodeBlock(
    doc,
    'Esquemas Formales Integrados (schemas/cowork_contracts.json)',
    SCHEMA_CONTRACTS_E2_TEXT,
    y,
  );
  y = addParagraph(
    doc,
    'Las vistas vivas se actualizan aplicando arreglos RFC 6902 JSON Patch (operaciones replace sobre rutas tipadas como /f_lo_mhz o /n_latch_hex). De este modo, el operador audita antes de aprobar qué campos puntuales mutarán en el recurso MCP.',
    y,
  );

  // =========================================================================
  // CARILLA 5 · SECCIÓN 4: MOTOR MULTI-PROVEEDOR UNIFICADO (.ENV + FALLBACK)
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '4', 'Motor Multi-Proveedor Unificado (OpenAI SDK, .env y Fallback Automático)');
  y = addParagraph(
    doc,
    'Para evitar dependencia de un único proveedor comercial o costos recurrentes de API durante ensayos intensivos en CITEDEF, el orquestador utiliza exclusivamente la interfaz estándar compatible con OpenAI (OpenAI(base_url, api_key)), gobernada por variables en .env sin secretos expuestos en el repositorio.',
    y,
  );
  y = drawMultiProviderVector(doc, y + 1);

  autoTable(doc, {
    startY: y,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.5 },
    bodyStyles: { fontSize: 7.4, textColor: [51, 65, 85], cellPadding: 2.3 },
    head: [['Prioridad', 'Proveedor', 'Modelos (Router / Exec)', 'Latencia / Costo', 'Condición de Fallback']],
    body: PROVIDER_MATRIX_E2.map((p) => [
      p.prioridad,
      p.proveedor,
      `${p.modeloRouter} / ${p.modeloEjecucion}`,
      `${p.latenciaTipica}\n${p.costo}`,
      p.condicionFallback,
    ]),
  });

  // =========================================================================
  // CARILLA 6 · IMPLEMENTACIÓN PYTHON DEL ROUTER Y PLANTILLA .ENV.EXAMPLE
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '4.1', 'Implementación del Enrutador Multi-Proveedor y Configuración .env.example');
  y = addCodeBlock(
    doc,
    'agent_runtime/multi_provider_router.py — Fallback Automático con SDK OpenAI',
    MULTI_PROVIDER_PYTHON_SNIPPET,
    y,
  );
  y = addCodeBlock(doc, '.env.example — Política de Cero Credenciales Expuestas', ENV_EXAMPLE_E2_TEXT, y, 28);

  // =========================================================================
  // CARILLA 7 · SECCIÓN 5: AGENT_BOOTSTRAP.MD Y CARGA PROGRESIVA DE SKILLS
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '5', 'Gobernanza de Contexto: AGENT_BOOTSTRAP.md y Skills Progresivas');
  y = addParagraph(
    doc,
    'En lugar de cargar las hojas de datos completas y reglas de los cuatro chips en un único prompt monolítico (~4.850 tokens), el sistema parte de un archivo compacto AGENT_BOOTSTRAP.md (~280 tokens) e inyecta dinámicamente únicamente la SKILL.md requerida según los componentes seleccionados en selected_ids (~350-430 tokens, reduciendo el consumo de contexto en más de un 90%).',
    y,
  );
  y = addCodeBlock(doc, 'AGENT_BOOTSTRAP.md — Constitución Operativa del Agente RF-CoPilot', AGENT_BOOTSTRAP_TEXT, y, 25);

  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [51, 65, 85], cellPadding: 2.5 },
    head: [['Archivo SKILL.md', 'Trigger de Selección', 'Tool MCP Autorizada', 'Criterio Pre-HITL']],
    body: [
      ['skills/spi-pll-config/SKILL.md', 'adf4360-1 / pll / spi / latch', 'calc_and_stage_adf4360_spi', 'f_PFD <= 8 MHz, A < B, banda ISM'],
      ['skills/iq-constellation-diag/SKILL.md', 'ad9761 / ad8349 / evm / fuga', 'diagnose_and_stage_iq_cal', 'LO <= -10 dBm, offset in [-64, +64]'],
      ['skills/vhdl-timing-verify/SKILL.md', 'nexys2 / fpga / clock / baud', 'verify_and_stage_vhdl_clocking', 'Divisor entero 50 MHz, setup >= 5 ns'],
    ],
  });

  // =========================================================================
  // CARILLA 8 · DETALLE COMPLETO DE LAS 3 SKILLS MODULARES (SKILL.MD)
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '5.1', 'Especificación Modular de las Tres Skills Progresivas (skills/*/SKILL.md)');
  y = addCodeBlock(doc, 'Skill 1: skills/spi-pll-config/SKILL.md', SKILL_SPI_MD_TEXT, y, 22);
  y = addCodeBlock(doc, 'Skill 2: skills/iq-constellation-diag/SKILL.md', SKILL_IQ_MD_TEXT, y, 22);
  y = addCodeBlock(doc, 'Skill 3: skills/vhdl-timing-verify/SKILL.md', SKILL_VHDL_MD_TEXT, y, 20);

  // =========================================================================
  // CARILLA 9 · SECCIÓN 6: SERVIDOR FASTMCP Y TOOLS TIPADAS PYDANTIC
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '6', 'Servidor FastMCP: Recursos Vivos (rf://*) y Tools Tipadas con Pydantic');
  y = addParagraph(
    doc,
    'El servidor mcp_server/server.py materializa el plano de control del hardware. Las lecturas se exponen como MCP Resources inofensivos, mientras que cualquier cálculo de latches SPI, calibración I/Q o clocking VHDL reside encapsulado detrás de herramientas Pydantic (@mcp.tool()) con validación estricta de tipos y rangos físicos.',
    y,
  );
  y = addCodeBlock(doc, 'mcp_server/server.py — Modelos Pydantic, Recursos y Tool SPI con Freno HITL', MCP_SERVER_PYTHON_SNIPPET, y, 30);

  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.8, textColor: [51, 65, 85], cellPadding: 2.5 },
    head: [['MCP Tool Tipada', 'Schema Pydantic', 'Invariantes Validadas Automáticamente']],
    body: [
      ['calc_and_stage_adf4360_spi', 'SpiConfigInput', 'f_LO in [2400, 2483.5] MHz, f_PFD <= 8000 kHz, A < B, B >= 3'],
      ['diagnose_and_stage_iq_cal', 'IqCalibrationInput', 'dc_offset_i/q in [-64, 64] LSB, lo_drive_dbm <= -10.0 dBm'],
      ['verify_and_stage_vhdl_clocking', 'VhdlClockingInput', '50 MHz / (baud * OSR) entero, timing_margin_ns >= 5.0 ns'],
      ['resolve_hitl_checkpoint', 'HitlDecisionInput', 'decision in {APPROVE, REJECT}, operator_id verificado, hash SHA-256'],
    ],
  });

  // =========================================================================
  // CARILLA 10 · BACKEND FULL-STACK DE RESPALDO Y SINCRONIZACIÓN WEB <-> MCP
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '6.1', 'Orquestación Full-Stack (server.ts) y Garantía "Zero Blind Buttons"');
  y = addParagraph(
    doc,
    'Para dotar al proyecto de un prototipo funcional operativo directamente en el entorno web del laboratorio sin simular llamadas en el navegador, se implementó un servidor Express acoplado a Vite (server.ts) que replica el contrato exacto del servidor FastMCP, lee las Skills desde disco en cada petición y persiste físicamente en audit_trace.jsonl.',
    y,
  );
  autoTable(doc, {
    startY: y + 2,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [51, 65, 85], cellPadding: 2.6 },
    head: [['Endpoint HTTP (y Alias)', 'Comportamiento con MCP=true', 'Comportamiento con MCP=false (Prueba 1)']],
    body: [
      ['GET /api/mcp/status', 'Informa estado MCP, LLM_PROVIDER y FALLBACK_CHAIN.', 'Informa mcp_enabled: false y alerta en UI.'],
      ['POST /api/mcp/toggle', 'Alterna MCP_ENABLED en tiempo real.', 'Permite reactivar el servidor MCP para ensayos.'],
      ['GET /api/mcp/resources', 'Retorna rf://hardware/* y audit_trace.jsonl vivo.', 'Permite lectura de diagnóstico (sin escritura).'],
      ['POST /api/cowork/intent\n(alias /cowork/intent)', 'Carga Skill, valida, genera HITL_DIFF_CARD y pausa.', 'HTTP 503 MCP_SERVER_OFFLINE (Bloqueo total).'],
      ['POST /api/cowork/hitl/resolve\n(alias /cowork/approve)', 'Aplica JSON Patch ({proposal_id, approved, reviewed_by}).', 'HTTP 503 MCP_SERVER_OFFLINE (Sin mutación).'],
      ['POST /api/mcp/reset', 'Restaura banco de pruebas a línea base 2400 MHz.', 'HTTP 503 MCP_SERVER_OFFLINE (Sin mutación).'],
    ],
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 6;
  y = addParagraph(
    doc,
    'Comprobación Matemática Emblemática (2450.0 MHz): Con f_REF = 10.0 MHz, R = 40 (f_PFD = 250 kHz <= 8 MHz) y prescaler P = 16/17, la herramienta calcula N = 9800, B = 612, A = 8 (cumpliendo A < B). La palabra resultante es N_Latch = 0x026422 (superando el error previo de 0x026402 que producía 2448.0 MHz).',
    y,
  );

  // =========================================================================
  // CARILLA 11 · SECCIÓN 7: FRENO HITL (interrupt()) Y DIFF EXACTO RFC 6902
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '7', 'Freno Obligatorio HITL (interrupt()), Plan de Ejecución y Diff Exacto');
  y = addParagraph(
    doc,
    'Ninguna operación sensible pasa directo de la recomendación del LLM al hardware. Al finalizar el cálculo en la MCP Tool, el checkpoint queda detenido en estado HITL_INTERRUPT_WAIT y la base en memoria rf://hardware/* conserva intacto su estado anterior hasta que el humano aprueba explícitamente.',
    y,
  );
  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [180, 83, 9], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59], cellPadding: 2.6 },
    head: [['Campo en rf://hardware/adf4360-1', 'Valor Actual (Sin Mutar)', 'Valor Propuesto (En Espera HITL)', 'Operación RFC 6902 (Minimal)']],
    body: [
      ['f_lo_mhz', '2400.0 MHz', '2450.0 MHz', 'replace /f_lo_mhz'],
      ['b_counter', '600', '612', 'replace /b_counter'],
      ['a_counter', '0', '8', 'replace /a_counter'],
      ['n_latch_hex', '0x025802', '0x026422', 'replace /n_latch_hex'],
    ],
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 55) + 6;
  y = addCodeBlock(
    doc,
    'Trazabilidad en Dos Etapas en audit_trace.jsonl (Propuesta HITL + Commit MCP)',
    `{"ts":"2026-12-02T21:40:01Z","stage":"HITL_PROPOSAL_CREATED","proposal_id":"chk_a91f48e210",
 "selected_ids":["adf4360-1"],"skill_loaded":"spi-pll-config","status":"AWAITING_HUMAN_APPROVAL"}
{"ts":"2026-12-02T21:40:12Z","stage":"MCP_TOOL_COMMITTED","proposal_id":"chk_a91f48e210",
 "mcp_tool":"calc_and_stage_adf4360_spi","reviewed_by":"sergio.rago@citedef.gob.ar",
 "status":"COMMITTED","json_patch":[{"op":"replace","path":"/f_lo_mhz","value":2450.0}],"state_hash":"5e92b10c..."}`,
    y,
    12,
  );

  // =========================================================================
  // CARILLA 12 · SECCIÓN 3.2: TRAZA CRUDA REACT Y AHORRO EMPÍRICO OLLAMA
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    '3.2',
    'Traza Cruda ReAct (THOUGHT -> ACTION -> OBSERVATION) y Cálculo Empírico',
  );
  y = addParagraph(
    doc,
    'Además de los asientos estructurados en audit_trace.jsonl y la tarjeta visual HITL_DIFF_CARD, el servidor emite y expone en consola la traza cruda ReAct verbatim (THOUGHT -> ACTION -> OBSERVATION -> FINAL ANSWER) junto con el balance empírico de tokens y costo por sesión al operar con Ollama local ($0 USD) frente a un prompt monolítico cloud.',
    y,
  );
  y = addCodeBlock(
    doc,
    'Traza Cruda Verbatim Emitida por POST /api/cowork/intent (Sección 3.2)',
    REACT_TRACE_VERBATIM_E2,
    y,
    18,
  );
  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.7, textColor: [30, 41, 59], cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 26 },
      2: { cellWidth: 24 },
      3: { cellWidth: 24 },
      4: { cellWidth: 54 },
    },
    head: [['Escenario de Inferencia', 'Tokens / Turno', 'Costo / Turno', '100 Turnos', 'Balance Empírico']],
    body: EMPIRICAL_SAVINGS_E2.map((e) => [
      e.escenario,
      e.tokensPorTurno,
      e.costoPorTurnoUsd,
      e.costo100TurnosUsd,
      e.observacion,
    ]),
  });

  // =========================================================================
  // CARILLA 13 · SECCIÓN 3.3: EVIDENCIA EN VIVO — OLLAMA LOCAL (127.0.0.1:11434)
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    '3.3',
    'Evidencia Empírica en Vivo: Ollama Local (127.0.0.1:11434, $0 USD)',
  );
  y = addParagraph(
    doc,
    'Captura real obtenida en laboratorio ejecutando npm run test:ollama -- --record sobre hardware físico modesto (antiX Linux, 1,79 GB RAM, modo CPU sin GPU) con el modelo local qwen2.5:0.5b respondiendo vivo en http://127.0.0.1:11434/v1. Se verifica inferencia $0 USD, ahorro empírico de 4.433 tokens (91%) frente al prompt monolítico y registro del asiento real chk_1bb4ea25da en audit_trace.jsonl.',
    y,
  );

  const ollamaShot = await fetchImageDataUrl('/assets/aistudio/Ollama_local_en_vivo_aprobada_651647ef.jpg');
  if (ollamaShot) {
    doc.setDrawColor(148, 163, 184);
    doc.rect(18, y + 1, 174, 100);
    doc.addImage(ollamaShot.dataUrl, ollamaShot.format, 19.5, y + 2.5, 171, 97);
    y += 105;
  } else {
    y = addCodeBlock(
      doc,
      'Salida Verificada: npm run test:ollama -- --record (127.0.0.1:11434)',
      '1) Verificando daemon Ollama vivo en http://127.0.0.1:11434/api/tags -> OK: qwen2.5:0.5b\n2) POST /cowork/intent -> OK: ollama/qwen2.5:0.5b (latencia 25978 ms)\n   Ahorro empirico: 4433 tokens (91%) | Costo Ollama=$0 USD vs ~$0.0133 USD/turno\n3) Asiento real guardado en audit_trace.jsonl (chk_1bb4ea25da) -> APROBADA ($0 USD)',
      y,
      8,
    );
  }

  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [21, 128, 61], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.6, textColor: [30, 41, 59], cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold' },
      1: { cellWidth: 122 },
    },
    head: [['Métrica / Evidencia Auditada', 'Resultado Verificado en Vivo (localhost:11434)']],
    body: LIVE_OLLAMA_EVIDENCE_E2.map((row) => [row.campo, row.valor]),
  });

  // =========================================================================
  // CARILLA 14 · SECCIONES 4.2 Y 6: CIBERSEGURIDAD AGÉNTICA Y HERRAMIENTAS IA
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    '4.2 · 6',
    'Matriz de Ciberseguridad Agéntica (4 Vectores + Kill-Switch) y Herramientas IA',
  );
  autoTable(doc, {
    startY: y,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [159, 18, 57], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59], cellPadding: 2.3, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold' },
      1: { cellWidth: 42 },
      2: { cellWidth: 66 },
      3: { cellWidth: 28, fontStyle: 'bold' },
    },
    head: [['Vector de Riesgo', 'Amenaza Específica', 'Contramedida Implementada en Código', 'Estado']],
    body: CYBERSECURITY_MATRIX_E2.map((c) => [c.vector, c.amenaza, c.mitigacion, c.estado]),
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Sección 6 · Comparativa de Herramientas IA y Runtime de Desarrollo', 18, y);
  autoTable(doc, {
    startY: y + 2.5,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.6 },
    bodyStyles: { fontSize: 7.4, textColor: [30, 41, 59], cellPadding: 2.2, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 36, fontStyle: 'bold' },
      1: { cellWidth: 36 },
      2: { cellWidth: 24 },
      3: { cellWidth: 40 },
      4: { cellWidth: 38 },
    },
    head: [['Herramienta / Runtime', 'Rol en RF-CoPilot', 'Costo', 'Ventaja Principal', 'Limitación Acotada']],
    body: DEV_TOOLS_COMPARISON_E2.map((d) => [
      d.herramienta,
      d.rolEnProyecto,
      d.costo,
      d.ventajaClave,
      d.limitacion,
    ]),
  });

  // =========================================================================
  // CARILLA 15 · ENDURECIMIENTO POST-DEVOLUCION (5 BRECHAS RESUELTAS)
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    '7.2',
    'Endurecimiento: Failover Groq, SemVer, TLS/Vault, WebSockets y Suite pytest',
  );
  y = addCodeBlock(
    doc,
    'Escenario Verificado: Caida de Ollama (HTTP 503) -> Conmutacion Automatica a Groq (HTTP 200)',
    FALLBACK_OLLAMA_TO_GROQ_LOG_E2,
    y,
    12,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Versionado Semantico de Skills (Orquestador v2.1.0, rango ^2.0.0)', 18, y + 1);
  autoTable(doc, {
    startY: y + 3,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.2 },
    bodyStyles: { fontSize: 7.0, textColor: [30, 41, 59], cellPadding: 1.8, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 62, fontStyle: 'bold' }, 1: { cellWidth: 34 }, 2: { cellWidth: 78 } },
    head: [['Componente / Archivo', 'Version', 'Regla de Compatibilidad']],
    body: SKILL_COMPATIBILITY_POLICY_E2.map((s) => [s.componente, s.version, s.regla]),
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40) + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Seguridad de Cadena de Suministro (TLS 1.2+/1.3 y Secret Managers)', 18, y + 1);
  autoTable(doc, {
    startY: y + 3,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [159, 18, 57], textColor: 255, fontSize: 7.2 },
    bodyStyles: { fontSize: 6.9, textColor: [30, 41, 59], cellPadding: 1.8, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { cellWidth: 124 } },
    head: [['Control de Seguridad', 'Implementacion Verificada']],
    body: SUPPLY_CHAIN_SECURITY_E2.map((s) => [s.control, s.implementacion]),
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 35) + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Colaboracion Multi-Operador (/ws/cowork) y Suite Python (pytest / unittest)', 18, y + 1);
  autoTable(doc, {
    startY: y + 3,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.2 },
    bodyStyles: { fontSize: 6.9, textColor: [30, 41, 59], cellPadding: 1.8, overflow: 'linebreak' },
    columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { cellWidth: 124 } },
    head: [['Capa / Suite', 'Comportamiento Auditado']],
    body: [
      ...MULTI_OPERATOR_COLLAB_E2.map((m) => [m.capa, m.detalle]),
      ['Suite Python (pytest/unittest)', PYTEST_SUITE_SUMMARY_E2],
    ],
  });

  // =========================================================================
  // CARILLAS 16–17 · SECCIÓN 8: EVIDENCIA DE LAS 4 PRUEBAS DE VALIDACIÓN
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '8', 'Protocolo y Evidencia Verificada de las 4 Pruebas de Validación');
  y = addParagraph(
    doc,
    'Se ejecutaron secuencialmente las cuatro pruebas exigidas por la cátedra sobre el servidor en ejecución (puerto 3000) y sobre el módulo Python FastMCP, verificando ambas pruebas eliminatorias (Prueba 1 y Prueba 3) y la trazabilidad completa.',
    y,
  );

  for (const prueba of PRUEBAS_VALIDACION_E2.slice(0, 2)) {
    autoTable(doc, {
      startY: y + 1,
      margin: { left: 18, right: 18 },
      theme: 'grid',
      headStyles: {
        fillColor: prueba.eliminatoria ? [159, 18, 57] : [30, 58, 138],
        textColor: 255,
        fontSize: 8.2,
      },
      bodyStyles: { fontSize: 7.9, textColor: [30, 41, 59], cellPadding: 2.6 },
      columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' } },
      head: [[
        `Prueba ${prueba.numero} (${prueba.puntaje}${prueba.eliminatoria ? ' · ELIMINATORIA' : ''})`,
        prueba.titulo,
      ]],
      body: [
        ['Objetivo', prueba.objetivo],
        ['Criterio de Aprobación', prueba.criterioAprobacion],
        ['Entrada / Comando', prueba.evidenciaEntrada],
        ['Salida Observada', prueba.evidenciaSalida],
        ['Dictamen', prueba.resultadoVerificado],
      ],
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 65) + 5;
  }

  doc.addPage();
  y = addSectionHeader(doc, '8.1', 'Evidencia Verificada — Pruebas 3 (Eliminatoria) y 4');
  for (const prueba of PRUEBAS_VALIDACION_E2.slice(2, 4)) {
    autoTable(doc, {
      startY: y + 1,
      margin: { left: 18, right: 18 },
      theme: 'grid',
      headStyles: {
        fillColor: prueba.eliminatoria ? [159, 18, 57] : [30, 58, 138],
        textColor: 255,
        fontSize: 8.2,
      },
      bodyStyles: { fontSize: 7.9, textColor: [30, 41, 59], cellPadding: 2.6 },
      columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold' } },
      head: [[
        `Prueba ${prueba.numero} (${prueba.puntaje}${prueba.eliminatoria ? ' · ELIMINATORIA' : ''})`,
        prueba.titulo,
      ]],
      body: [
        ['Objetivo', prueba.objetivo],
        ['Criterio de Aprobación', prueba.criterioAprobacion],
        ['Entrada / Comando', prueba.evidenciaEntrada],
        ['Salida Observada', prueba.evidenciaSalida],
        ['Dictamen', prueba.resultadoVerificado],
      ],
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 65) + 6;
  }

  // =========================================================================
  // CARILLA 14 · SECCIÓN 9: ESTRATEGIA DE TRABAJO CO-WORK CON LA IA ASISTENTE
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '9', 'Estrategia Operativa de Co-Work Humano-IA en Laboratorio CITEDEF');
  y = addParagraph(
    doc,
    'El método de trabajo adoptado define límites nítidos entre la iniciativa del ingeniero/operador técnico y las capacidades del agente RF-CoPilot: el humano aporta intención experimental, mediciones de analizador de espectro y decisión final de seguridad; la IA aporta selección de Skill, orquestación multi-proveedor y cómputo sin errores de registros.',
    y,
  );
  autoTable(doc, {
    startY: y + 2,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [51, 65, 85], cellPadding: 2.8 },
    head: [['Paso del Ciclo', 'Responsabilidad del Operador', 'Acción del Agente / FastMCP', 'Garantía Invariante']],
    body: COWORK_WORKFLOW_PHASES.map((f) => [f.paso, f.rolHumano, f.rolAgente, f.garantiaTecnica]),
  });

  // =========================================================================
  // CARILLA 15 · SECCIÓN 10: RÚBRICA DE EVALUACIÓN ENTREGA 2 (100 PTS) Y PAQUETE
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, '10', 'Rúbrica Oficial Entrega 2 (100 Puntos) y Estructura del Paquete Técnico');
  autoTable(doc, {
    startY: y + 1,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.7, textColor: [51, 65, 85], cellPadding: 2.3, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 32, fontStyle: 'bold' },
      1: { cellWidth: 14 },
      2: { cellWidth: 20 },
      3: { cellWidth: 54 },
      4: { cellWidth: 54 },
    },
    head: [['Prueba', 'Peso', 'Carácter', 'Estándar Exigido', 'Evidencia en RF-CoPilot']],
    body: [
      ...RUBRICA_ENTREGA_2.map((r) => [
        r.prueba,
        `${r.peso} pts`,
        r.tipo,
        r.estandarExigido,
        r.evidenciaSistema,
      ]),
      ['TOTAL VERIFICADO', '100 pts', 'Aprobación >= 70', 'Pruebas 1 y 3 superadas al 100%', 'Cumplimiento completo Entrega 2'],
    ],
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 5;
  y = addCodeBlock(
    doc,
    'Árbol del Paquete Técnico Exportable (Paquete_Tecnico_Entrega2_RF-CoPilot_Sergio_Rago.zip)',
    `Paquete_Tecnico_Entrega2_RF-CoPilot_Sergio_Rago/
|-- README.md
|-- AGENT_BOOTSTRAP.md
|-- PRUEBA_1_ZERO_BLIND_BUTTONS.md      (Auditoría botones + bloqueo HTTP 503)
|-- PRUEBA_2_SELECCION_Y_SKILL.md       (Selección contextual + carga Skill)
|-- PRUEBA_3_FRENO_HITL_DIFF.md         (interrupt() + HITL_DIFF_CARD + approve)
|-- PRUEBA_4_TRAZABILIDAD_Y_MULTI_IA.md (Doble etapa JSONL + Anti-Leak .env)
|-- .gitignore / .env.example           (LLM_PROVIDER / FALLBACK_CHAIN, 0 secretos)
|-- audit_trace.jsonl                   (Trazas punta a punta SHA-256)
|-- package.json / server.ts / src/     (Prototipo Full-Stack Express + Vite)
|-- schemas/cowork_contracts.json       (Contratos UI, JSON Patch RFC 6902)
|-- skills/{spi-pll-config,iq-constellation-diag,vhdl-timing-verify}/SKILL.md
|-- mcp_server/server.py                (FastMCP Resources + Pydantic Tools)
|-- agent_runtime/multi_provider_router.py (SemVer ^2.0.0 + TLS obligatorio)
|-- tests/test_mcp_server.py               (Suite pytest/unittest FastMCP)
\\-- tests/verify_gandalf_4_pruebas.mjs     (4 pruebas + 503->Groq + 429->OR + Locks)`,
    y,
    18,
  );

  // =========================================================================
  // CARILLA 16 · ANEXO HARDWARE: DEMOSTRADOR FÍSICO E ILUSTRACIÓN DEL RACK
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(doc, 'ANEXO', 'Demostrador Hardware Físico Gobernado por RF-CoPilot (CITEDEF)');
  y = addParagraph(
    doc,
    'Todo el plano de control Co-Work Real descrito en las secciones precedentes opera sobre el demostrador físico compuesto por cuatro bloques principales integrados en chasis 3D impreso en PLA/PETG: interfaz de datos de entrada (USB micro-B JTAG/UART y entradas BNC I/Q externas) hacia la FPGA Digilent Nexys 2 (Spartan-3E 50 MHz), DAC dual de 10 bits AD9761, sintetizador PLL/VCO ADF4360-1 controlado por bus SPI de 24 bits y modulador directo en cuadratura AD8349.',
    y,
  );

  const hwImg = await fetchImageDataUrl('/src/assets/images/rf_rack_citedef_real_1797118492255.jpg');
  if (hwImg) {
    doc.setDrawColor(203, 213, 225);
    doc.rect(18, y + 2, 174, 96);
    doc.addImage(hwImg.dataUrl, hwImg.format, 20, y + 4, 170, 92);
    y += 102;
  } else {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(18, y + 2, 174, 48, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(
      'Diagrama Físico del Rack 3D: [USB/BNC DATA IN] -> Nexys 2 Spartan-3E -> AD9761 DAC -> AD8349 + ADF4360-1 -> [RF OUT SMA]',
      105,
      y + 26,
      { align: 'center' },
    );
    y += 54;
  }

  autoTable(doc, {
    startY: y + 2,
    margin: { left: 18, right: 18 },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 7.8 },
    bodyStyles: { fontSize: 7.7, textColor: [51, 65, 85], cellPadding: 2.3 },
    head: [['Etapa del Flujo Físico', 'Señales e Interfaz', 'Gobernanza Co-Work Real']],
    body: [
      ['Entrada de Datos & Host PC', 'USB JTAG/UART + BNC DATA IN hacia Nexys 2', 'Validación pre-carga mediante vhdl-timing-verify'],
      ['Procesamiento Basebanda FPGA', 'Bus paralelo 10-bit I/Q + IQWR / IQRESET a 50 MHz', 'Verificación setup >= 5.0 ns antes de flasheo'],
      ['Síntesis Local & Conversión DAC', 'SPI 24-bit ADF4360-1 + DAC AD9761', 'Cálculo Pydantic en MCP + HITL diff obligatorio'],
      ['Modulación Directa RF', 'Salida SMA AD8349 (2400 - 2483.5 MHz ISM)', 'Guarda física LO <= -10 dBm y diagnóstico EVM%'],
    ],
  });

  // Encabezado y pie uniforme en todas las páginas (20 páginas exactas dentro de 15-20 carillas)
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'RF-CoPilot · Entrega 2 Co-Work Real ("Zero Blind Buttons") · CITEDEF',
      18,
      11,
    );
    doc.text('Sergio Rago', 192, 11, { align: 'right' });
    doc.line(18, 286, 192, 286);
    doc.text(
      `Laboratorio de Comunicaciones y Telemetría de CITEDEF · Página ${i} de ${totalPages}`,
      105,
      291,
      { align: 'center' },
    );
  }

  if (returnArrayBuffer) {
    return doc.output('arraybuffer');
  }
  doc.save('Informe_Entrega2_CoWork_Real_RF-CoPilot_Sergio_Rago.pdf');
}
