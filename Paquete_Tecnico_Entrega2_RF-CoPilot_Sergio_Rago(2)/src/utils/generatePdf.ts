import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  LORA_OPTIMIZATION_TABLE,
  RF_DPO_PAIRS,
  RF_MODELFILE_TEXT,
  RF_SFT_DATASET_JSONL,
  UNSLOTH_TRAINING_SNIPPET,
} from '../data/loraSpecData';
import {
  ABSTRACT_TEXT,
  DRY_RUN_SCENARIOS,
  FICHA_TECNICA,
  GRAPH_NODES,
  MEMORY_SQL_DDL,
  MERMAID_GRAPH_CODE,
  METAMORFOSIS_FASES,
  RUBRICA_EVALUACION,
  WORKING_STATE_JSON,
} from '../data/specData';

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

function drawStateDiagramVector(doc: jsPDF, startY: number): number {
  const boxTop = startY;
  const boxLeft = 18;
  const boxW = 174;
  const boxH = 76;

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(boxLeft, boxTop, boxW, boxH, 2, 2, 'FD');

  const drawNode = (
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    sub: string,
    fillRgb: [number, number, number],
    borderRgb: [number, number, number],
    textRgb: [number, number, number],
  ) => {
    doc.setFillColor(...fillRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.35);
    doc.roundedRect(x, y, w, h, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.4);
    doc.setTextColor(...textRgb);
    doc.text(title, x + w / 2, y + 5.2, { align: 'center' });
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.1);
    doc.setTextColor(71, 85, 105);
    doc.text(sub, x + w / 2, y + 9.5, { align: 'center' });
  };

  // Start circle -> Supervisor
  doc.setFillColor(15, 23, 42);
  doc.circle(24, boxTop + 37, 2.1, 'F');
  drawArrow(doc, 26.1, boxTop + 37, 33.5, boxTop + 37, [71, 85, 105]);

  // Supervisor
  drawNode(
    34,
    boxTop + 30,
    34,
    14,
    'Supervisor / Router',
    'Tier 1 SLM (JSON)',
    [239, 246, 255],
    [29, 78, 216],
    [30, 58, 138],
  );

  // Supervisor -> 3 Workers (with arrowheads)
  drawArrow(doc, 68, boxTop + 34, 78.5, boxTop + 17, [71, 85, 105]);
  drawArrow(doc, 68, boxTop + 37, 78.5, boxTop + 37, [71, 85, 105]);
  drawArrow(doc, 68, boxTop + 40, 78.5, boxTop + 57, [71, 85, 105]);

  // 3 Workers
  drawNode(
    79,
    boxTop + 10,
    39,
    13,
    'Worker SPI / PLL',
    'calc_adf4360_latches()',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );
  drawNode(
    79,
    boxTop + 30.5,
    39,
    13,
    'Worker Constelación I/Q',
    'diagnose_iq_impairment()',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );
  drawNode(
    79,
    boxTop + 51,
    39,
    13,
    'Worker Timing VHDL',
    'check_spartan3e_timing()',
    [255, 255, 255],
    [148, 163, 184],
    [15, 23, 42],
  );

  // Workers -> Critic (with arrowheads)
  drawArrow(doc, 118, boxTop + 17, 128.5, boxTop + 34, [71, 85, 105]);
  drawArrow(doc, 118, boxTop + 37, 128.5, boxTop + 37, [71, 85, 105]);
  drawArrow(doc, 118, boxTop + 57, 128.5, boxTop + 40, [71, 85, 105]);

  // Critic
  drawNode(
    129,
    boxTop + 30,
    31,
    14,
    'Critic / Evaluador',
    'Tier 3 Reasoning',
    [255, 251, 235],
    [217, 119, 6],
    [146, 64, 14],
  );

  // Feedback REVISE loop (top, with downward arrow into Supervisor)
  doc.setDrawColor(180, 83, 9);
  doc.setLineWidth(0.35);
  doc.line(144.5, boxTop + 30, 144.5, boxTop + 6);
  doc.line(144.5, boxTop + 6, 51, boxTop + 6);
  drawArrow(doc, 51, boxTop + 6, 51, boxTop + 29.5, [180, 83, 9]);
  doc.setFont('courier', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(146, 64, 14);
  doc.text('REVISE [iter < 3 & hash_nuevo]', 98, boxTop + 4.3, { align: 'center' });

  // Critic -> HITL & Hard Stop (with arrowheads)
  drawArrow(doc, 160, boxTop + 34, 164.6, boxTop + 20, [5, 150, 105]);
  drawArrow(doc, 160, boxTop + 40, 164.6, boxTop + 54, [220, 38, 38]);

  drawNode(
    165,
    boxTop + 13,
    24,
    13,
    'HITL Gate',
    'APPROVE',
    [236, 253, 245],
    [5, 150, 105],
    [6, 95, 70],
  );
  drawNode(
    165,
    boxTop + 48,
    24,
    13,
    'Hard Stop',
    'iter >= 3',
    [254, 242, 242],
    [220, 38, 38],
    [153, 27, 27],
  );

  doc.setFont('courier', 'normal');
  doc.setFontSize(6.4);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Fig. 1 - Grafo de estados RF-CoPilot acoplado a Memoria Híbrida (Working + pgvector RAG + PostgreSQL DWH)',
    boxLeft + 2,
    boxTop + boxH - 2.5,
  );

  return boxTop + boxH + 6;
}

async function loadIllustrationBytes(): Promise<Uint8Array | null> {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') {
    return null;
  }
  try {
    const res = await fetch('/src/assets/images/rf_rack_citedef_real_1797118492255.jpg');
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function generateSpecPdf(
  returnBuffer = false,
  preloadedImageBytes?: Uint8Array | null,
): Promise<ArrayBuffer | void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const contentW = pageWidth - marginX * 2;
  let y = 20;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 20) {
      doc.addPage();
      y = 20;
    }
  };

  const addSectionHeader = (kicker: string, title: string, forceNewPage = false) => {
    if (forceNewPage) {
      doc.addPage();
      y = 20;
    } else {
      ensureSpace(24);
    }
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(29, 78, 216);
    doc.text(kicker.toUpperCase(), marginX, y);
    y += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(title, contentW) as string[];
    doc.text(titleLines, marginX, y);
    y += (titleLines.length - 1) * 5.6 + 3;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 6;
  };

  const addSubHeader = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX, y);
    y += 5;
  };

  const addParagraph = (text: string, fontSize = 9.5) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, contentW) as string[];
    const blockH = lines.length * (fontSize * 0.43) + 3;
    ensureSpace(blockH);
    doc.text(lines, marginX, y, { lineHeightFactor: 1.38 });
    y += blockH;
  };

  const addCodeBlock = (title: string, code: string) => {
    doc.setFont('courier', 'normal');
    doc.setFontSize(7.0);
    const codeLines = code.split('\n');
    const wrappedLines: string[] = [];
    for (const line of codeLines) {
      const split = doc.splitTextToSize(line || ' ', contentW - 6) as string[];
      wrappedLines.push(...split);
    }

    const lineH = 3.12;
    const totalBoxH = 10 + wrappedLines.length * lineH + 4;
    // Keep entire code block intact on same page whenever it fits within a page
    if (totalBoxH <= pageHeight - 44) {
      ensureSpace(totalBoxH);
    } else {
      ensureSpace(32);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, marginX, y);
    y += 3.5;

    doc.setFont('courier', 'normal');
    doc.setFontSize(7.0);
    doc.setTextColor(30, 41, 59);

    let idx = 0;
    while (idx < wrappedLines.length) {
      const remainingOnPage = Math.floor((pageHeight - 22 - y) / lineH);
      const chunkCount = Math.max(1, Math.min(wrappedLines.length - idx, remainingOnPage));
      const chunk = wrappedLines.slice(idx, idx + chunkCount);
      const boxH = chunk.length * lineH + 4;

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.25);
      doc.rect(marginX, y, contentW, boxH, 'FD');
      doc.text(chunk, marginX + 3, y + 4);

      y += boxH + 4;
      idx += chunkCount;
      if (idx < wrappedLines.length) {
        doc.addPage();
        y = 20;
      }
    }
  };

  // --- PORTADA FORMAL Y FICHA TÉCNICA ---
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'INGENIERÍA AGÉNTICA FORMAL · ENTREGA SPEC-DRIVEN · PREVENCIÓN DE BUCLES Y GOBERNANZA DE TOKENS',
    marginX,
    y,
  );
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(
    'RF-CoPilot: Sistema Multiagente de Asistencia para Síntesis SPI y Diagnóstico I/Q en Demostrador FPGA Nexys 2',
    contentW,
  ) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7.4 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Autor: Sergio Rago  ·  Modalidad Individual  ·  Laboratorio de Comunicaciones y Telemetría de CITEDEF',
    marginX,
    y,
  );
  y += 8;

  doc.setDrawColor(203, 213, 225);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 7;

  addSubHeader('Portada Formal y Ficha Técnica');

  const abstractWordCount = ABSTRACT_TEXT.trim().split(/\s+/).filter(Boolean).length;
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Campo de Ficha Técnica', 'Especificación del Equipo']],
    body: [
      ...FICHA_TECNICA.map((f) => [f.campo, f.especificacion]),
      [`Resumen Ejecutivo (Abstract)\n(${abstractWordCount} / 250 palabras)`, ABSTRACT_TEXT],
    ],
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.8,
      cellPadding: 3,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [241, 245, 249],
      textColor: [15, 23, 42],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 48, fontStyle: 'bold' },
      1: { cellWidth: contentW - 48 },
    },
  });

  // --- SECCIÓN 1 ---
  addSectionHeader('Sección 1', 'Justificación de Autonomía y Caso de Negocio', true);

  addSubHeader('1.1 El Problema Dinámico no Lineal');
  addParagraph(
    'El demostrador tecnológico de modulación digital integra una FPGA Digilent Nexys 2 (Xilinx Spartan-3E a 50 MHz) conectada a un bus multiplexado de 10 bits hacia un DAC dual AD9761, un sintetizador PLL/VCO integrado ADF4360-1 programado por interfaz SPI de 24 bits y un modulador en cuadratura directo a RF AD8349, montados sobre un chasis impreso en 3D (Ender-3 S1 Plus). Aunque el hardware físico ejecuta modulación BPSK, QPSK, 8-PSK y 16-QAM, su puesta en marcha en laboratorio presenta un problema diagnóstico no lineal que invalida tanto los scripts determinísticos como los prompts monolíticos.',
  );
  addParagraph(
    'Por qué fracasa un flujo lineal de código: Un síntoma observable en el banco (por ejemplo, "el PLL no engancha en MUXOUT" o "la constelación 16-QAM colapsa en 4 puntos con fuga en la portadora") no tiene un mapeo 1-a-1 con una única causa. La ecuación del sintetizador ADF4360-1 (f_LO = (B*P + A) * f_REF / R) acopla de forma no lineal los contadores R, A, B, la restricción A < B, el límite del detector de fase (f_PFD <= 8 MHz) y la corriente de bomba de carga (I_CP). Una distorsión I/Q puede originarse indistintamente en la polaridad o sincronismo de IQWR/IQRESET en VHDL, en el timing del divisor de reloj de la Nexys 2 o en un offset DC o desbalance analógico en el AD8349.',
  );
  addParagraph(
    'Por qué fracasa un prompt monolítico: Entregar las hojas de datos de Analog Devices a un único modelo conversacional derivó en alucinación aritmética de palabras SPI de 24 bits, recomendaciones de frecuencias PFD fuera de especificación, secuencias de carga SPI invertidas (N -> R en lugar de R -> Control -> N) y bucles de disculpas vacías al iterar sobre mediciones EVM.',
  );

  addSubHeader('1.2 Definición del Dominio y Reglas de Actuación');
  addParagraph(
    'RF-CoPilot opera estrictamente como un asistente de software en banco de laboratorio (Hardware-in-the-Loop Advisory) para el Laboratorio de Comunicaciones y Telemetría de CITEDEF, gobernando la interacción diagnóstica y de configuración entre el operador técnico y los tres subsistemas programables:',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Subsistema Cubierto', 'Acciones Autónomas Permitidas', 'Límites de Seguridad y Gobernanza']],
    body: [
      [
        'Síntesis PLL ADF4360-1',
        'Cálculo determinístico de latches de 24 bits (R, Control, N), verificación de banda VCO y secuencia SPI.',
        'Bloqueo estricto si f_PFD > 8 MHz, A >= B o frecuencia fuera de banda autorizada en laboratorio.',
      ],
      [
        'Cadena I/Q (AD9761 + AD8349)',
        'Clasificación de deterioro en constelaciones (fuga LO, desbalance I/Q, error de fase) desde métricas EVM y espectro.',
        'Prohibido sugerir excitación > -10 dBm en entrada LO/IQ sin confirmación previa de atenuadores.',
      ],
      [
        'Interfaz FPGA Nexys 2',
        'Cálculo de divisores desde reloj 50 MHz, verificación de setup/hold IQWR/IQRESET y restricciones UCF.',
        'Toda escritura SPI en vivo o reprogramación JTAG exige aprobación explícita en compuerta HITL.',
      ],
    ],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.8, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // --- SECCIÓN 2 ---
  addSectionHeader('Sección 2', 'Topología del Sistema y Grafo de Estados Agénticos', true);
  addParagraph(
    'La arquitectura implementa una máquina de estados finita y determinística que separa el enrutamiento ligero, la ejecución determinística mediante herramientas tipadas y la auditoría física rigurosa. Cada nodo posee un contrato JSON validado y límites explícitos.',
  );

  y = drawStateDiagramVector(doc, y);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Rol del Agente', 'Tier / Modelo', 'Responsabilidad, Tools y Límites de Acción']],
    body: GRAPH_NODES.map((n) => [
      n.label,
      n.modelTier,
      `${n.responsabilidad}\nLímites: ${n.limitesAccion}\nTools: ${n.tools.join(', ')}`,
    ]),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.6, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 36, fontStyle: 'bold' },
      1: { cellWidth: 38 },
      2: { cellWidth: contentW - 74 },
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  addCodeBlock('Especificación Formal Mermaid (stateDiagram-v2)', MERMAID_GRAPH_CODE);
  addCodeBlock(
    `Contrato JSON · ${GRAPH_NODES[0].contractName} (Supervisor_Router)`,
    GRAPH_NODES[0].contractSample,
  );
  addCodeBlock(
    `Contrato JSON · ${GRAPH_NODES[1].contractName} (Worker_SPI_PLL)`,
    GRAPH_NODES[1].contractSample,
  );
  addCodeBlock(
    `Contrato JSON · ${GRAPH_NODES[2].contractName} (Worker_IQ_Diag)`,
    GRAPH_NODES[2].contractSample,
  );
  addCodeBlock(
    `Contrato JSON · ${GRAPH_NODES[3].contractName} (Worker_VHDL_Timing)`,
    GRAPH_NODES[3].contractSample,
  );
  addCodeBlock(
    `Contratos JSON · ${GRAPH_NODES[4].contractName} & ${GRAPH_NODES[5].contractName}`,
    `${GRAPH_NODES[4].contractSample}\n\n${GRAPH_NODES[5].contractSample}`,
  );

  // --- SECCIÓN 3 ---
  addSectionHeader('Sección 3', 'Persistencia Híbrida y Arquitectura de Memoria', true);
  addParagraph(
    'Para evitar el colapso de la ventana de atención al manipular hojas de datos extensas de Analog Devices y capturas de laboratorio, el sistema separa la memoria efímera de ejecución, el conocimiento técnico vectorial y la auditoría transaccional inmutable.',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Tipo de Memoria Agéntica', 'Implementación Técnica y Resguardo']],
    body: [
      [
        'Memoria de Corto Plazo (Working Memory)',
        'Estado tipado del grafo (AgentGraphState) persistido en checkpointer Redis/MemorySaver. Almacena únicamente métricas extraídas (EVM%, fuga LO, contadores R/A/B, contador de iteraciones y hashes SHA-256), purgando trazas CSV crudas tras su extracción.',
      ],
      [
        'Memoria Episódica / Semántica (RAG)',
        'Base vectorial pgvector sobre PostgreSQL con índice HNSW (similitud coseno, 768 dims). Indexa por componente y sección los datasheets ADF4360-1, AD9761, AD8349, manual Digilent Nexys 2 y fallas históricas de laboratorio.',
      ],
      [
        'Memoria Transaccional / Hechos (DWH)',
        'Esquema relacional PostgreSQL append-only (lab_sessions y spi_register_audits). Registra de forma inmutable cada terna de latches de 24 bits, veredicto del Critic, tokens consumidos, state_hash y firma humana HITL.',
      ],
    ],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 3, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' }, 1: { cellWidth: contentW - 52 } },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  addCodeBlock('Esquema Working Memory (JSON Typed State)', WORKING_STATE_JSON);
  addCodeBlock('DDL PostgreSQL + pgvector (RAG HNSW + Auditoría Inmutable DWH)', MEMORY_SQL_DDL);

  // --- SECCIÓN 4 ---
  addSectionHeader('Sección 4', 'Ingeniería de Costos, Latencia y Prevención de Bucles Infinitos', true);
  addParagraph(
    'Toda sesión está gobernada por un cálculo determinístico de peor escenario (Worst-Case Token Cost): C_worst = T_router + k_max * (T_worker + T_tool + T_critic) + T_synth. El estado se compacta entre iteraciones descartando texto conversacional redundante.',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Componente del Grafo', 'Frecuencia Máxima', 'Tokens / Llamada', 'Subtotal Peor Escenario']],
    body: [
      ['Supervisor / Router (SLM Tier 1)', '1 invocación inicial', '1.100 tok', '1.100 tok'],
      ['Worker Especialista + RAG (3 chunks)', 'k_max = 3 iteraciones', '3.180 tok', '9.540 tok'],
      ['Retorno Tools Tipadas (JSON compacto)', 'k_max = 3 iteraciones', '900 tok', '2.700 tok'],
      ['Critic / Evaluador (Reasoning Tier 3)', 'k_max = 3 iteraciones', '2.400 tok', '7.200 tok'],
      ['Sintetizador de Guía para Operador / HITL', '1 invocación final', '1.400 tok', '1.400 tok'],
      ['TOTAL PEOR ESCENARIO (Hard Cap = 25.000 tok)', 'k_max = 3', '-', '21.940 tok'],
    ],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.6, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  addSubHeader('Condiciones de Corte Firme (Hard Stops) y Estrategia Multi-Modelo');
  addParagraph(
    '1) Límite estricto de reintentos del Critic (k_max = 3): Al tercer rechazo REVISE, el grafo transiciona forzosamente a Hard_Stop_Escalation y deriva el expediente al responsable de laboratorio de CITEDEF.\n' +
      '2) Detector de bucles SHA-256: Antes de invocar herramientas, se verifica sha256(tool_name + canonical_args); si se repite en la sesión, se corta el ciclo inmediatamente.\n' +
      '3) Presupuesto Pre-Flight (25.000 tok): Se bloquea cualquier llamada si tokens_used + max_tokens_out supera el techo.\n' +
      '4) Model Tiering: Tier 1 (SLM 7B-8B / Flash-Lite) para Ingress y Routing (< 220 ms); Tier 2 (Flash) para invocación de tools y RAG; Tier 3 (Reasoning) exclusivamente para el Critic.',
  );

  for (const scenario of DRY_RUN_SCENARIOS) {
    addSubHeader(`Traza Validada · ${scenario.title}`);
    addParagraph(`Consulta: "${scenario.studentPrompt}" | Resultado: ${scenario.outcome}`, 8.5);
    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      head: [['Paso', 'Nodo', 'Acción / Payload', 'Veredicto', 'Acumulado']],
      body: scenario.steps.map((s) => [
        `0${s.step}`,
        s.node,
        s.payloadSummary,
        s.verdict,
        `${s.cumulativeTokens.toLocaleString('es-AR')} tok`,
      ]),
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 7.5, cellPadding: 2.2, lineColor: [203, 213, 225], lineWidth: 0.2 },
      headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
  }

  // --- SECCIÓN 5 ---
  addSectionHeader('Sección 5', 'Expediente de Co-Work: Metamorfosis Agéntica', true);
  addParagraph(
    'La arquitectura actual de RF-CoPilot refleja la evolución desde la primera propuesta centrada en hardware hacia un sistema multiagente de software formalmente acotado:',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Fase de Co-Diseño', 'Evolución de la Arquitectura del Sistema']],
    body: METAMORFOSIS_FASES.map((m) => [m.fase, m.evolucion]),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 3, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 52, fontStyle: 'bold' }, 1: { cellWidth: contentW - 52 } },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // --- SECCIÓN 6 ---
  addSectionHeader('Sección 6', 'Rúbrica de Evaluación (Medio Ciclo)', false);

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Criterio Evaluado', 'Peso', 'Estándar Exigido', 'Evidencia en esta Entrega']],
    body: RUBRICA_EVALUACION.map((r) => [r.criterio, r.peso, r.estandar, r.evidencia]),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8.2, cellPadding: 2.8, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold' },
      1: { cellWidth: 14, halign: 'right', fontStyle: 'bold' },
      2: { cellWidth: 56 },
      3: { cellWidth: contentW - 108 },
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // --- SECCIÓN 7: EXTENSIÓN EDGE QLORA / GGUF ---
  addSectionHeader(
    'Sección 7 · Extensión Edge Soberana',
    'Despliegue en Notebook sin GPU (QLoRA, DPO, Poda y GGUF)',
    true,
  );
  addParagraph(
    'Para ejecutar RF-CoPilot de forma 100% local en una notebook sin GPU dedicada en CITEDEF (~1.9 GB de RAM, costo $0 USD), se entrena mediante QLoRA (4-bit NF4) en GPU T4 gratuita con Unsloth, se alinea mediante DPO, se recortan físicamente las matrices embed_tokens/lm_head descartando idiomas no usados (manteniendo Español/Inglés/Código/Hex) y se exporta en formato GGUF Q4_K_M para Ollama CPU (num_gpu=0).',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Técnica / Etapa', 'Aplicación en RF-CoPilot', 'Beneficio en Notebook sin GPU']],
    body: LORA_OPTIMIZATION_TABLE.map((row) => [
      row.tecnica,
      row.aplicacionRfCopilot,
      row.impactoNotebook,
    ]),
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.6, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' }, 1: { cellWidth: 70 }, 2: { cellWidth: contentW - 112 } },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  addSubHeader('7.1 Pares de Alineación DPO para Seguridad RF');
  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Escenario', 'Respuesta Elegida (Chosen)', 'Respuesta Rechazada (Rejected)']],
    body: RF_DPO_PAIRS.map((p) => [p.escenario, p.elegida, p.rechazada]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.4,
      cellPadding: 2.4,
      overflow: 'linebreak',
      lineColor: [203, 213, 225],
      lineWidth: 0.2,
    },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold' },
      1: { cellWidth: 76 },
      2: { cellWidth: contentW - 114 },
    },
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  addCodeBlock('Dataset SFT de Ejemplo (dataset_rf_copilot_clase7.jsonl)', RF_SFT_DATASET_JSONL);
  addCodeBlock('Modelfile Optimizado para Notebook sin GPU (Ollama CPU)', RF_MODELFILE_TEXT);
  addCodeBlock('Pipeline Producción Unsloth QLoRA + Poda Física Embeddings + GGUF + Modelfile', UNSLOTH_TRAINING_SNIPPET);

  // --- ANEXO FINAL: ILUSTRACIÓN DEL DISPOSITIVO FINAL ---
  const imageBytes = preloadedImageBytes !== undefined ? preloadedImageBytes : await loadIllustrationBytes();
  addSectionHeader(
    'Anexo Técnico · Arquitectura Física Integrada',
    'Ilustración del Dispositivo Final (Entrada de Datos + FPGA + Placas ADI + Chasis 3D)',
    true,
  );
  addParagraph(
    'Representación conceptual del demostrador asistido por RF-CoPilot en el Laboratorio de Comunicaciones y Telemetría de CITEDEF. El flujo físico parte desde la entrada de datos de información a transmitir (puerto frontal USB/UART y entrada banda base BNC hacia la FPGA), donde la placa Digilent (Nexys 2 / Spartan-3E) procesa el bitstream, realiza el mapeo de constelación y formatea las palabras de 10 bits hacia el DAC dual AD9761, enlazándose por puentes coaxiales SMA al sintetizador PLL/VCO ADF4360-1 y al modulador en cuadratura AD8349 dentro del chasis modular impreso en 3D.',
  );

  if (imageBytes && imageBytes.byteLength > 0) {
    const imgW = contentW;
    const imgH = (imgW * 9) / 16;
    ensureSpace(imgH + 14);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.rect(marginX, y, imgW, imgH);
    doc.addImage(imageBytes, 'JPEG', marginX, y, imgW, imgH);
    y += imgH + 5;
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    const capLines = doc.splitTextToSize(
      'Fig. 2 - Render conceptual de banco del demostrador modular asistido por RF-CoPilot: entrada de datos de información (USB/BNC izquierdo) hacia la FPGA, procesamiento y formateo I/Q, transferencia por bus paralelo a tres placas de evaluación Analog Devices (AD9761, ADF4360-1 y AD8349) y salidas coaxiales SMA frontales sobre chasis impreso en 3D.',
      contentW,
    ) as string[];
    doc.text(capLines, marginX, y);
    y += capLines.length * 4 + 4;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    head: [['Módulo Físico', 'Función en el Demostrador', 'Interacción con RF-CoPilot']],
    body: [
      [
        'Entrada de Datos + FPGA Nexys 2 (Spartan-3E)',
        'Ingesta de datos de información a transmitir (USB/UART y BNC banda base), mapeo BPSK/QPSK/8-PSK/16-QAM, formateo de bus 10-bit y sincronismo IQWR/IQRESET hacia el DAC.',
        'Worker_VHDL_Timing verifica divisores, tasa de baudios, sobremuestreo y márgenes setup/hold antes de JTAG.',
      ],
      [
        'Etapa RF (AD9761 + ADF4360-1 + AD8349)',
        'DAC dual I/Q de 10 bits, sintetizador LO PLL/VCO y modulador en cuadratura directo con puentes coaxiales hacia salidas SMA frontales.',
        'Worker_SPI_PLL calcula latches de 24 bits y Worker_IQ_Diag audita constelaciones y fuga LO.',
      ],
      [
        'Chasis Modular Impreso 3D',
        'Contención mecánica sobre separadores de bronce, panel frontal de entrada de datos/salidas RF y ventilación pasiva.',
        'Garantiza repetibilidad física de ensayos en banco de laboratorio de CITEDEF.',
      ],
    ],
    theme: 'grid',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 2.6, lineColor: [203, 213, 225], lineWidth: 0.2 },
    headStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
  });

  // Add consistent page footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(marginX, pageHeight - 14, pageWidth - marginX, pageHeight - 14);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'Sergio Rago · RF-CoPilot · Laboratorio de Comunicaciones y Telemetría de CITEDEF',
      marginX,
      pageHeight - 9.5,
    );
    doc.text(`Página ${i} de ${totalPages}`, pageWidth - marginX, pageHeight - 9.5, { align: 'right' });
  }

  if (returnBuffer) {
    return doc.output('arraybuffer');
  }
  doc.save('RF-CoPilot_Ingenieria_Agentica_Sergio_Rago.pdf');
}
