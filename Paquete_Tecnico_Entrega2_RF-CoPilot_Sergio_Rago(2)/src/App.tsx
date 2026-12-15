import { useMemo, useState } from 'react';
import { CodeArtifactBlock } from './components/CodeArtifactBlock';
import { DeviceIllustrationSection } from './components/DeviceIllustrationSection';
import { DriveUploadPanel } from './components/DriveUploadPanel';
import { Entrega2View } from './components/Entrega2View';
import { LocalEdgeSection } from './components/LocalEdgeSection';
import { StateGraphInteractive } from './components/StateGraphInteractive';
import { TokenBudgetSimulator } from './components/TokenBudgetSimulator';
import { TopBar } from './components/TopBar';
import {
  ABSTRACT_TEXT,
  FICHA_TECNICA,
  MEMORY_SQL_DDL,
  METAMORFOSIS_FASES,
  RUBRICA_EVALUACION,
  WORKING_STATE_JSON,
} from './data/specData';
import { generateEntrega2Pdf } from './utils/generateEntrega2Pdf';
import { generateSpecPdf } from './utils/generatePdf';
import { generateStudyGuidePdf } from './utils/generateStudyGuidePdf';

export default function App() {
  const [activeMode, setActiveMode] = useState<'entrega2' | 'entrega1'>('entrega2');
  const abstractWordCount = useMemo(
    () => ABSTRACT_TEXT.trim().split(/\s+/).filter(Boolean).length,
    [],
  );

  const handleDownloadPdf = () => {
    if (activeMode === 'entrega2') {
      void generateEntrega2Pdf();
    } else {
      void generateSpecPdf();
    }
  };

  const handleDownloadStudyGuide = () => {
    void generateStudyGuidePdf();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        onPrint={handleDownloadPdf}
        onDownloadStudyGuide={handleDownloadStudyGuide}
        activeMode={activeMode}
      />

      <main className="max-w-[1040px] mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        {/* Selector de Entrega dentro de main */}
        <div
          role="tablist"
          aria-label="Entregas del proyecto RF-CoPilot"
          className="no-print flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-md p-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'entrega2'}
            onClick={() => setActiveMode('entrega2')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              activeMode === 'entrega2'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Entrega 2 · Co-Work Real ("Zero Blind Buttons") + Prototipo Vivo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'entrega1'}
            onClick={() => setActiveMode('entrega1')}
            className={`px-4 py-2 text-xs font-semibold rounded transition-colors cursor-pointer ${
              activeMode === 'entrega1'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            Entrega 1 · Arquitectura Multiagente Base, Edge QLoRA &amp; Hardware
          </button>
        </div>

        <DriveUploadPanel activeMode={activeMode} />

        {activeMode === 'entrega2' ? (
          <Entrega2View />
        ) : (
          <>

        {/* PORTADA FORMAL Y FICHA TÉCNICA */}
        <section
          id="portada"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 print-flat"
        >
          <div className="text-xs font-mono uppercase tracking-widest text-slate-500">
            Ingeniería Agéntica Formal · Entrega Spec-Driven · Prevención de Bucles y Gobernanza de Tokens
          </div>

          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 mt-4 leading-tight max-w-3xl [text-wrap:balance]">
            RF-CoPilot: Sistema Multiagente de Asistencia para Síntesis SPI y Diagnóstico I/Q en Demostrador FPGA Nexys 2
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span>Autor: Sergio Rago</span>
            <span aria-hidden="true">·</span>
            <span>Modalidad Individual</span>
            <span aria-hidden="true">·</span>
            <span>Dominio: Telecomunicaciones Digitales, FPGA y RF</span>
            <span aria-hidden="true">·</span>
            <span>Revisión 2.0 (Adecuada a Rúbrica Nivel 3)</span>
          </div>

          <div className="mt-8 border-t border-slate-200 pt-8">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
              Portada Formal y Ficha Técnica
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-6 w-56 font-semibold">Campo de Ficha Técnica</th>
                    <th className="py-2.5 font-semibold">Especificación del Equipo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {FICHA_TECNICA.map((item) => (
                    <tr key={item.campo}>
                      <td className="py-3 pr-6 font-semibold text-slate-900 align-top">
                        {item.campo}
                      </td>
                      <td className="py-3 text-slate-700 leading-relaxed align-top">
                        {item.especificacion}
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-3 pr-6 font-semibold text-slate-900 align-top">
                      Resumen Ejecutivo (Abstract)
                      <div className="text-xs font-mono font-normal text-slate-500 mt-1 tabular-nums">
                        {abstractWordCount} / 250 palabras máx.
                      </div>
                    </td>
                    <td className="py-3 text-slate-700 leading-relaxed align-top">
                      {ABSTRACT_TEXT}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECCIÓN 1 · JUSTIFICACIÓN DE AUTONOMÍA Y CASO DE NEGOCIO */}
        <section
          id="seccion-1"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-8 print-flat print-break-before"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 1
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Justificación de Autonomía y Caso de Negocio
            </h2>
          </header>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">
              1.1 El Problema Dinámico no Lineal
            </h3>
            <p className="text-sm md:text-base text-slate-700 leading-relaxed">
              El demostrador tecnológico de modulación digital integra una FPGA Digilent Nexys 2 (Xilinx Spartan-3E a 50 MHz) conectada a un bus multiplexado de 10 bits hacia un DAC dual AD9761, un sintetizador PLL/VCO integrado ADF4360-1 programado por interfaz SPI de 24 bits y un modulador en cuadratura directo a RF AD8349, montados sobre un chasis impreso en 3D (Ender-3 S1 Plus). Aunque el hardware físico ejecuta modulación BPSK, QPSK, 8-PSK y 16-QAM, su puesta en marcha por parte de operadores técnicos y pasantes presenta un problema diagnóstico no lineal que invalida tanto los scripts determinísticos tradicionales como los prompts monolíticos de propósito general.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <div className="border border-slate-200 rounded-md p-5 bg-slate-50/50 print-avoid-break">
                <h4 className="text-sm font-semibold text-slate-900 mb-2">
                  Por qué fracasa un flujo lineal de código
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Un síntoma observable en el banco (por ejemplo, «el PLL no engancha en MUXOUT» o «la constelación 16-QAM colapsa en 4 puntos con fuga en la portadora») no tiene un mapeo 1-a-1 con una única causa. La ecuación del sintetizador ADF4360-1 (<span className="font-mono text-xs">f_LO = (B·P + A) · f_REF / R</span>) acopla de forma no lineal los contadores <span className="font-mono text-xs">R</span>, <span className="font-mono text-xs">A</span>, <span className="font-mono text-xs">B</span>, la restricción <span className="font-mono text-xs">A &lt; B</span>, el límite del detector de fase (<span className="font-mono text-xs">f_PFD ≤ 8 MHz</span>) y la corriente de bomba de carga (<span className="font-mono text-xs">I_CP</span>). A su vez, una distorsión I/Q puede originarse indistintamente en la polaridad o sincronismo de <span className="font-mono text-xs">IQWR/IQRESET</span> en VHDL, en el timing del divisor de reloj de la Nexys 2 o en un offset DC o desbalance analógico en el AD8349. Un árbol <span className="font-mono text-xs">if/else</span> fijo explota combinatoriamente ante consultas ambiguas en lenguaje natural y mediciones parciales de osciloscopio.
                </p>
              </div>

              <div className="border border-slate-200 rounded-md p-5 bg-slate-50/50 print-avoid-break">
                <h4 className="text-sm font-semibold text-slate-900 mb-2">
                  Por qué fracasa un prompt monolítico
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  En nuestras pruebas iniciales, entregar las hojas de datos de Analog Devices a un único modelo conversacional derivó en tres fallas críticas: (1) <strong>alucinación aritmética de bits</strong> al generar palabras hexadecimales de 24 bits (<span className="font-mono text-xs">R/Control/N Latch</span>) con paridad y bits de direccionamiento erróneos; (2) <strong>pérdida de restricciones cruzadas</strong>, recomendando frecuencias PFD fuera de especificación o secuencias de carga SPI invertidas (<span className="font-mono text-xs">N → R</span> en lugar de <span className="font-mono text-xs">R → Control → N</span> con retardo de inicialización); y (3) <strong>bucles de disculpas vacías</strong> cuando el operador reportaba que el EVM seguía por encima del 10%. Solo un grafo agéntico con herramientas matemáticas tipadas, búsqueda RAG en datasheets y un Critic independiente garantiza convergencia verificada.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 border-t border-slate-200 pt-6">
            <h3 className="text-lg font-semibold text-slate-900">
              1.2 Definición del Dominio y Reglas de Actuación
            </h3>
            <p className="text-sm md:text-base text-slate-700 leading-relaxed">
              <strong>RF-CoPilot</strong> opera estrictamente como un <em>asistente de software en banco de laboratorio (Hardware-in-the-Loop Advisory)</em> para el Laboratorio de Comunicaciones y Telemetría de CITEDEF. No reemplaza el diseño físico de PCB/FPGA, sino que gobierna la interacción diagnóstica y de configuración entre el operador técnico e ingeniero responsable y los tres subsistemas programables del demostrador:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Subsistema Cubierto</th>
                    <th className="py-2 pr-4 font-semibold">Acciones Autónomas Permitidas</th>
                    <th className="py-2 font-semibold">Límites de Seguridad y Gobernanza</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      Síntesis PLL ADF4360-1
                    </td>
                    <td className="py-2.5 pr-4">
                      Cálculo determinístico de latches de 24 bits (R, Control, N), verificación de banda VCO y secuencia temporal de carga SPI.
                    </td>
                    <td className="py-2.5">
                      Bloqueo estricto si <span className="font-mono text-xs">f_PFD &gt; 8 MHz</span>, <span className="font-mono text-xs">A ≥ B</span> o frecuencia fuera de banda ISM/laboratorio autorizada.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      Cadena I/Q (AD9761 + AD8349)
                    </td>
                    <td className="py-2.5 pr-4">
                      Clasificación de deterioro en constelaciones (fuga LO, desbalance I/Q, error de fase) a partir de métricas de EVM y espectro.
                    </td>
                    <td className="py-2.5">
                      Prohibido sugerir incrementos de excitación por encima de <span className="font-mono text-xs">-10 dBm</span> en entrada LO/IQ sin confirmación previa de atenuadores.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                      Interfaz FPGA Nexys 2
                    </td>
                    <td className="py-2.5 pr-4">
                      Cálculo de divisores desde reloj de 50 MHz, verificación de setup/hold de <span className="font-mono text-xs">IQWR/IQRESET</span> y restricciones UCF.
                    </td>
                    <td className="py-2.5">
                      Cualquier escritura SPI en vivo o reprogramación JTAG exige aprobación explícita en la compuerta Human-in-the-Loop.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECCIÓN 2 · TOPOLOGÍA DEL SISTEMA Y GRAFO DE ESTADOS AGÉNTICOS */}
        <section
          id="seccion-2"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-8 print-flat print-break-before"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 2
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Topología del Sistema y Grafo de Estados Agénticos
            </h2>
          </header>

          <p className="text-sm md:text-base text-slate-700 leading-relaxed">
            La arquitectura implementa una máquina de estados finita y determinística (compatible con LangGraph) que separa el enrutamiento ligero, la ejecución determinística mediante herramientas tipadas y la auditoría física rigurosa. A diferencia de la primera versión declarativa, cada agente posee un contrato JSON validado por esquema y límites explícitos de ejecución.
          </p>

          <StateGraphInteractive />

          <div className="space-y-3 pt-2 print-avoid-break">
            <h3 className="text-lg font-semibold text-slate-900">
              Matriz de Roles, Herramientas y Límites de Acción
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold w-52">Rol del Agente en el Grafo</th>
                    <th className="py-2.5 font-semibold">Responsabilidad y Límites de Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                      Supervisor / Router
                    </td>
                    <td className="py-3 leading-relaxed">
                      Analiza el objetivo global del operador técnico (configuración de portadora LO, ajuste de baudios en Spartan-3E o falla en constelación), planifica la subtarea mínima y deriva mediante <span className="font-mono text-xs">SupervisorPlanSchema</span> al especialista correspondiente. Tiene prohibido calcular códigos hexadecimales directamente.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                      Workers Especialistas (Tools)
                    </td>
                    <td className="py-3 leading-relaxed">
                      Tres nodos desacoplados con herramientas tipadas de solo lectura y cómputo exacto: <span className="font-mono text-xs">Worker_SPI_PLL</span> (<span className="font-mono text-xs">calc_adf4360_latches()</span>), <span className="font-mono text-xs">Worker_IQ_Diag</span> (<span className="font-mono text-xs">diagnose_iq_impairment()</span>) y <span className="font-mono text-xs">Worker_VHDL_Timing</span> (<span className="font-mono text-xs">check_spartan3e_timing()</span>), respaldados por consultas RAG a datasheets.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                      Critic / Evaluador
                    </td>
                    <td className="py-3 leading-relaxed">
                      Audita la respuesta del Worker contra restricciones físicas de hoja de datos (límites PFD, relación <span className="font-mono text-xs">A &lt; B</span>, secuencia <span className="font-mono text-xs">R→Ctrl→N</span>, niveles en AD8349) y citas verificables. Decide de forma ternaria: <span className="font-mono text-xs">APPROVE</span>, <span className="font-mono text-xs">REVISE</span> o <span className="font-mono text-xs">ESCALATE_HITL</span>.
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                      Human-in-the-Loop Gate
                    </td>
                    <td className="py-3 leading-relaxed">
                      Intervención humana obligatoria antes de ejecutar cualquier efecto irreversible sobre el hardware del demostrador: grabación de los latches SPI de 24 bits en el ADF4360-1 o actualización de parámetros/bitstream JTAG en la FPGA Nexys 2.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECCIÓN 3 · PERSISTENCIA HÍBRIDA Y ARQUITECTURA DE MEMORIA */}
        <section
          id="seccion-3"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-8 print-flat print-break-before"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 3
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Persistencia Híbrida y Arquitectura de Memoria
            </h2>
          </header>

          <p className="text-sm md:text-base text-slate-700 leading-relaxed">
            Para evitar el colapso de la ventana de atención al manipular hojas de datos extensas de Analog Devices y capturas de laboratorio, el sistema implementa un esquema de memoria tripartito que separa el estado efímero de ejecución, el conocimiento técnico recuperable por similitud y el registro contable inmutable.
          </p>

          <div className="overflow-x-auto print-avoid-break">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold w-64">Tipo de Memoria Agéntica</th>
                  <th className="py-2.5 font-semibold">Implementación Técnica y Resguardo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                    Memoria de Corto Plazo (Working Memory)
                  </td>
                  <td className="py-3 leading-relaxed">
                    Estado tipado del grafo actual (<span className="font-mono text-xs">AgentGraphState</span>) persistido por <span className="font-mono text-xs">session_id</span> en checkpointer Redis/MemorySaver. Almacena únicamente métricas extraídas (EVM%, fuga LO, contadores R/A/B, contador de iteraciones y hashes SHA-256 recientes), purgando trazas CSV crudas de osciloscopio tras la extracción para impedir saturación del contexto.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                    Memoria Episódica / Semántica (RAG)
                  </td>
                  <td className="py-3 leading-relaxed">
                    Base vectorial <span className="font-mono text-xs">pgvector</span> sobre PostgreSQL con índice HNSW (similitud coseno, embeddings de 768 dimensiones). Indexa por componente y sección las hojas de datos oficiales (<span className="font-mono text-xs">ADF4360-1.pdf</span>, <span className="font-mono text-xs">AD9761.pdf</span>, <span className="font-mono text-xs">AD8349.pdf</span>, manual Digilent Nexys 2) y episodios históricos de fallas resueltas en el laboratorio.
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                    Memoria Transaccional / Hechos (DWH)
                  </td>
                  <td className="py-3 leading-relaxed">
                    Esquema relacional PostgreSQL de tipo <em>append-only</em> (<span className="font-mono text-xs">lab_sessions</span> y <span className="font-mono text-xs">spi_register_audits</span>). Registra de forma inmutable cada terna de latches de 24 bits propuesta, el veredicto del Critic, los tokens consumidos, el <span className="font-mono text-xs">state_hash</span> y la firma humana de aprobación en la compuerta HITL.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CodeArtifactBlock
              title="Esquema de Working Memory (Estado del Grafo)"
              languageLabel="JSON Typed State"
              code={WORKING_STATE_JSON}
            />
            <CodeArtifactBlock
              title="Persistencia Vectorial (RAG) + Auditoría Inmutable (DWH)"
              languageLabel="PostgreSQL + pgvector DDL"
              code={MEMORY_SQL_DDL}
            />
          </div>
        </section>

        {/* SECCIÓN 4 · INGENIERÍA DE COSTOS, LATENCIA Y PREVENCIÓN DE BUCLES INFINITOS */}
        <section
          id="seccion-4"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-8 print-flat print-break-before"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 4
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Ingeniería de Costos, Latencia y Prevención de Bucles Infinitos
            </h2>
          </header>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-slate-900">
              4.1 Presupuesto Formal de Tokens por Invocación y Techo Acotado
            </h3>
            <p className="text-sm md:text-base text-slate-700 leading-relaxed">
              Toda sesión agéntica está gobernada por un cálculo determinístico de peor escenario (<em>Worst-Case Token Cost</em>) que impide el crecimiento descontrolado del historial conversacional. El estado entre iteraciones se compacta reemplazando el razonamiento previo por el JSON estructurado de la herramienta y la lista puntual de violaciones del Critic.
            </p>

            <div className="overflow-x-auto print-avoid-break">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Componente del Grafo</th>
                    <th className="py-2 pr-4 font-semibold">Frecuencia Máxima</th>
                    <th className="py-2 pr-4 font-semibold text-right">Entrada + Salida / Llamada</th>
                    <th className="py-2 font-semibold text-right">Subtotal Peor Escenario</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-slate-700 font-mono tabular-nums text-xs">
                  <tr>
                    <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">
                      Supervisor / Router (SLM Tier 1)
                    </td>
                    <td className="py-2.5 pr-4 font-sans">1 invocación inicial</td>
                    <td className="py-2.5 pr-4 text-right">1.100 tok</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">1.100 tok</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">
                      Worker Especialista + Contexto RAG (3 chunks)
                    </td>
                    <td className="py-2.5 pr-4 font-sans">k_max = 3 iteraciones</td>
                    <td className="py-2.5 pr-4 text-right">3.180 tok</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">9.540 tok</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">
                      Retorno de Herramientas Tipadas (JSON compacto)
                    </td>
                    <td className="py-2.5 pr-4 font-sans">k_max = 3 iteraciones</td>
                    <td className="py-2.5 pr-4 text-right">900 tok</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">2.700 tok</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">
                      Critic / Evaluador (Reasoning Tier 3)
                    </td>
                    <td className="py-2.5 pr-4 font-sans">k_max = 3 iteraciones</td>
                    <td className="py-2.5 pr-4 text-right">2.400 tok</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">7.200 tok</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 font-sans font-medium text-slate-900">
                      Sintetizador de Guía para Operador / HITL
                    </td>
                    <td className="py-2.5 pr-4 font-sans">1 invocación final</td>
                    <td className="py-2.5 pr-4 text-right">1.400 tok</td>
                    <td className="py-2.5 text-right font-semibold text-slate-900">1.400 tok</td>
                  </tr>
                  <tr className="bg-slate-50 border-t border-slate-300">
                    <td className="py-2.5 pr-4 font-sans font-bold text-slate-900" colSpan={3}>
                      Total Peor Escenario Nominal (k_max = 3) · Circuit Breaker Hard Cap = 25.000 tokens
                    </td>
                    <td className="py-2.5 text-right font-bold text-blue-700">21.940 tok</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print-avoid-break">
            <div className="border border-slate-200 rounded-md p-5 space-y-2.5">
              <h4 className="text-sm font-semibold text-slate-900">
                4.2 Condiciones de Corte Firme (Hard Stops)
              </h4>
              <ul className="text-sm text-slate-700 space-y-2 leading-relaxed list-disc pl-4">
                <li>
                  <strong>Límite de reintentos del Critic (<span className="font-mono text-xs">k_max = 3</span>):</strong> Al tercer veredicto <span className="font-mono text-xs">REVISE</span>, el grafo fuerza la transición al nodo <span className="font-mono text-xs">Hard_Stop_Escalation</span> y deriva el expediente al responsable de laboratorio de CITEDEF.
                </li>
                <li>
                  <strong>Detector de bucles por Hash SHA-256:</strong> Antes de ejecutar cualquier tool, se calcula <span className="font-mono text-xs">sha256(tool_name + canonical_args)</span>. Si coincide con una invocación previa dentro de la misma sesión, se aborta el ciclo por repetición estéril.
                </li>
                <li>
                  <strong>Presupuesto Pre-Flight (<span className="font-mono text-xs">25.000 tok</span>):</strong> Ningún nodo puede despachar una llamada al LLM si <span className="font-mono text-xs">tokens_used + max_tokens_out &gt; token_budget_cap</span>.
                </li>
              </ul>
            </div>

            <div className="border border-slate-200 rounded-md p-5 space-y-2.5">
              <h4 className="text-sm font-semibold text-slate-900">
                4.3 Estrategia Multi-Modelo (Model Tiering)
              </h4>
              <ul className="text-sm text-slate-700 space-y-2 leading-relaxed list-disc pl-4">
                <li>
                  <strong>Tier 1 · SLM Local Adelgazado (Qwen2.5-3B GGUF Q4_K_M en Ollama CPU):</strong> Con poda de idiomas (ES/EN/Código) y adaptador LoRA <span className="font-mono text-xs">lora_rf_router</span>; corre en ~1.9 GB RAM con <span className="font-mono text-xs">num_gpu=0</span> para <span className="font-mono text-xs">Ingress</span> y enrutamiento JSON (&lt; 220 ms).
                </li>
                <li>
                  <strong>Tier 2 · Modelo de Ejecución (1 Base + Adaptador LoRA RF / Flash):</strong> Invocación estructurada de herramientas tipadas y síntesis RAG sobre hojas de datos de Analog Devices usando adaptador <span className="font-mono text-xs">lora_spi_iq_diag</span> (~38 MB).
                </li>
                <li>
                  <strong>Tier 3 · Razonamiento Profundo (Reasoning / LoRA DPO Critic):</strong> Arbitraje estricto en <span className="font-mono text-xs">Critic_Evaluator</span> alineado mediante DPO constitucional sobre reglas físicas de RF/VHDL antes de habilitar la compuerta HITL.
                </li>
              </ul>
            </div>
          </div>

          <TokenBudgetSimulator />
        </section>

        {/* SECCIÓN 5 · EXPEDIENTE DE CO-WORK: METAMORFOSIS AGÉNTICA */}
        <section
          id="seccion-5"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-6 print-flat print-break-before"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 5
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Expediente de Co-Work: Metamorfosis Agéntica
            </h2>
          </header>

          <p className="text-sm md:text-base text-slate-700 leading-relaxed">
            La arquitectura actual de <strong>RF-CoPilot</strong> es el resultado directo de un proceso iterativo de rediseño humano-IA motivado por la revisión crítica de la primera entrega, pasando de una propuesta centrada exclusivamente en hardware a una ingeniería agéntica de software formalmente acotada.
          </p>

          <div className="overflow-x-auto print-avoid-break">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold w-64">Fase de Co-Diseño</th>
                  <th className="py-2.5 font-semibold">Evolución de la Arquitectura del Sistema</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {METAMORFOSIS_FASES.map((item) => (
                  <tr key={item.fase}>
                    <td className="py-3.5 pr-4 font-semibold text-slate-900 align-top">
                      {item.fase}
                    </td>
                    <td className="py-3.5 leading-relaxed align-top">{item.evolucion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border border-slate-200 rounded-md p-5 bg-slate-50/60 print-avoid-break">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Cuellos de Botella Resueltos en el Rediseño
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-700 leading-relaxed">
              <div>
                <div className="font-semibold text-slate-900 mb-1">
                  1. Desacople de Cálculo Binario
                </div>
                <p>
                  Se prohibió al LLM calcular manualmente bits de latches del ADF4360-1; el cómputo entero pasó a <span className="font-mono">calc_adf4360_latches()</span> y el agente solo interpreta y audita parámetros.
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900 mb-1">
                  2. Compresión de Estado entre Ciclos
                </div>
                <p>
                  En lugar de reinyectar todo el diálogo en el loop del Critic, el Working State conserva solo el JSON de salida de herramienta y el motivo de rechazo.
                </p>
              </div>
              <div>
                <div className="font-semibold text-slate-900 mb-1">
                  3. Separación Segura del Hardware
                </div>
                <p>
                  Ningún agente tiene acceso directo de escritura a JTAG o SPI: toda acción física queda bloqueada detrás de la compuerta HITL auditada en PostgreSQL.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECCIÓN 6 · RÚBRICA DE EVALUACIÓN Y TRAZABILIDAD */}
        <section
          id="seccion-6"
          className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-6 print-flat print-avoid-break"
        >
          <header className="border-b border-slate-200 pb-4">
            <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
              Sección 6
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mt-1">
              Rúbrica de Evaluación (Medio Ciclo) y Resolución de Observaciones
            </h2>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Criterio Evaluado</th>
                  <th className="py-2.5 pr-4 font-semibold w-20 text-right">Peso</th>
                  <th className="py-2.5 pr-4 font-semibold">Estándar Exigido</th>
                  <th className="py-2.5 font-semibold">Evidencia en esta Entrega</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {RUBRICA_EVALUACION.map((row) => (
                  <tr key={row.criterio}>
                    <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                      {row.criterio}
                    </td>
                    <td className="py-3 pr-4 font-mono tabular-nums font-semibold text-slate-900 text-right align-top">
                      {row.peso}
                    </td>
                    <td className="py-3 pr-4 leading-relaxed align-top">{row.estandar}</td>
                    <td className="py-3 leading-relaxed align-top">{row.evidencia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </section>

        {/* SECCIÓN 7 · EXTENSIÓN EDGE: QLORA, DPO, PODA DE IDIOMAS Y OLLAMA CPU */}
        <LocalEdgeSection />

        {/* ANEXO TÉCNICO · ILUSTRACIÓN DEL DISPOSITIVO FINAL */}
        <DeviceIllustrationSection />
          </>
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white py-6 px-6 text-center text-xs text-slate-500">
        Sergio Rago · Co-Work Real ("Zero Blind Buttons") · Laboratorio de Comunicaciones y Telemetría de CITEDEF
      </footer>
    </div>
  );
}
