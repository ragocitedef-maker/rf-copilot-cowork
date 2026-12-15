import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { STUDY_CONCEPT_MAP, STUDY_MODULES, STUDY_QUIZ } from '../data/studyGuideData';

export async function generateStudyGuidePdf(returnBuffer = false): Promise<ArrayBuffer | void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const contentW = pageWidth - marginX * 2; // 174 mm
  let y = 22;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 22) {
      doc.addPage();
      y = 22;
    }
  };

  const addSectionHeader = (kicker: string, title: string, forceNewPage = false) => {
    if (forceNewPage) {
      doc.addPage();
      y = 22;
    } else {
      ensureSpace(26);
    }
    doc.setFont('courier', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(29, 78, 216);
    doc.text(kicker.toUpperCase(), marginX, y);
    y += 5.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(15, 23, 42);
    const lines = doc.splitTextToSize(title, contentW) as string[];
    doc.text(lines, marginX, y);
    y += (lines.length - 1) * 5.6 + 3.5;

    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.35);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 6;
  };

  const addParagraph = (text: string, fontSize = 9.4) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(fontSize);
    doc.setTextColor(51, 65, 85);
    const lines = doc.splitTextToSize(text, contentW) as string[];
    const lineH = fontSize * 0.44;
    ensureSpace(lines.length * lineH + 4);
    doc.text(lines, marginX, y, { lineHeightFactor: 1.38 });
    y += lines.length * lineH + 4;
  };

  const addCalloutBox = (label: string, body: string, fillRgb: [number, number, number], borderRgb: [number, number, number], labelRgb: [number, number, number]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    const lines = doc.splitTextToSize(body, contentW - 8) as string[];
    const boxH = 10 + lines.length * 4.0 + 3;
    ensureSpace(boxH + 4);

    doc.setFillColor(...fillRgb);
    doc.setDrawColor(...borderRgb);
    doc.setLineWidth(0.35);
    doc.roundedRect(marginX, y, contentW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(...labelRgb);
    doc.text(label, marginX + 4, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(30, 41, 59);
    doc.text(lines, marginX + 4, y + 10.2, { lineHeightFactor: 1.32 });
    y += boxH + 4.5;
  };

  // =========================================================================
  // PORTADA Y MAPA CONCEPTUAL DE ESTUDIO
  // =========================================================================
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(29, 78, 216);
  doc.text('GUÍA DE ESTUDIO APLICADA · INGENIERÍA AGÉNTICA & LLMOPS · CITEDEF', marginX, y);
  y += 7.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.setTextColor(15, 23, 42);
  const coverTitle = doc.splitTextToSize(
    'Guía de Estudio: Todos los Conceptos de Ingeniería de IA Aplicados en RF-CoPilot',
    contentW,
  ) as string[];
  doc.text(coverTitle, marginX, y);
  y += coverTitle.length * 7.0 + 2;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Autor: Sergio Rago · Síntesis práctica alineada con AI Engineering (Chip Huyen), Building AI Agents y LLM Engineer\'s Handbook',
    marginX,
    y,
    { maxWidth: contentW },
  );
  y += 10;

  addParagraph(
    'Esta guía conecta directamente la teoría moderna de Ingeniería de IA con cada componente real construido en RF-CoPilot (Entregas 1 y 2). Está pensada como hoja de ruta de estudio y preparación para defensa oral ante cátedra o equipo de laboratorio, completándose con el repositorio abierto oficial chiphuyen/aie-book y huyenchip.com/blog a costo $0.',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: [30, 41, 59], cellPadding: 2.5, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 64 },
      2: { cellWidth: 64 },
    },
    head: [['Tema Teórico (Bibliografía)', 'Implementación Real en RF-CoPilot', 'Por Qué Se Decidió Así']],
    body: STUDY_CONCEPT_MAP.map((row) => [
      row.conceptoLibro,
      row.implementacionRfCopilot,
      row.porQueImporta,
    ]),
  });

  // =========================================================================
  // MÓDULOS DE ESTUDIO (1 AL 7)
  // =========================================================================
  for (const mod of STUDY_MODULES) {
    addSectionHeader(`Módulo ${mod.numero} · ${mod.ejeTeorico}`, mod.titulo, true);
    addParagraph(mod.resumen);

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX },
      theme: 'grid',
      headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.2 },
      bodyStyles: { fontSize: 8.2, textColor: [30, 41, 59], cellPadding: 2.8, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 50, fontStyle: 'bold' },
        1: { cellWidth: 124 },
      },
      head: [['Concepto Clave', 'Explicación Práctica para Dominar el Tema']],
      body: mod.conceptosClave.map((c) => [c.termino, c.explicacion]),
    });
    y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 60) + 6;

    addCalloutBox(
      'Cómo aparece en tu app RF-CoPilot',
      mod.ejemploEnTuApp,
      [239, 246, 255],
      [147, 197, 253],
      [30, 58, 138],
    );
    addCalloutBox(
      'Error típico que debés evitar',
      mod.trampaComun,
      [255, 241, 242],
      [253, 164, 175],
      [159, 18, 57],
    );
  }

  // =========================================================================
  // MÓDULO 8 · PREGUNTAS CLAVE DE AUTOEVALUACIÓN Y DEFENSA ORAL
  // =========================================================================
  addSectionHeader(
    'Módulo 8 · Autoevaluación y Defensa Técnica',
    '10 Preguntas Clave de Cátedra con Respuesta Modelo',
    true,
  );
  addParagraph(
    'Usá estas diez preguntas para comprobar si podés explicar con tus propias palabras cada decisión de ingeniería desde cero, sin depender del asistente.',
  );

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX },
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8.2 },
    bodyStyles: { fontSize: 8.0, textColor: [30, 41, 59], cellPadding: 2.6, overflow: 'linebreak' },
    columnStyles: {
      0: { cellWidth: 58, fontStyle: 'bold' },
      1: { cellWidth: 116 },
    },
    head: [['Pregunta Frecuente de Evaluación', 'Respuesta Modelo Precisa']],
    body: STUDY_QUIZ.map((q) => [q.pregunta, q.respuestaModelo]),
  });

  // Encabezado y pie uniforme
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text('Guía de Estudio · Ingeniería Agéntica Aplicada en RF-CoPilot', marginX, 11);
    doc.text('Sergio Rago', pageWidth - marginX, 11, { align: 'right' });
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);
    doc.text(
      `Material complementario a costo $0 · Página ${i} de ${totalPages}`,
      pageWidth / 2,
      pageHeight - 7.5,
      { align: 'center' },
    );
  }

  if (returnBuffer) {
    return doc.output('arraybuffer');
  }
  doc.save('Guia_Estudio_Ingenieria_Agentica_RF-CoPilot_Sergio_Rago.pdf');
}
