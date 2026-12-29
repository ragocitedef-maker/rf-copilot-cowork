import { useState } from 'react';
import { Archive, FileDown, GitBranch, ShieldAlert } from 'lucide-react';
import {
  ABSTRACT_E2,
  AGENT_BOOTSTRAP_TEXT,
  BOTONES_MIGRADOS_E1_E2,
  COWORK_WORKFLOW_PHASES,
  CYBERSECURITY_MATRIX_E2,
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
import { downloadEntrega2ZipPackage } from '../utils/exportEntrega2Zip';
import {
  generateEntrega2Pdf,
  getStoredRepoUrl,
  setStoredRepoUrl,
} from '../utils/generateEntrega2Pdf';
import { CodeArtifactBlock } from './CodeArtifactBlock';
import { CoWorkConsole } from './CoWorkConsole';

export function Entrega2View() {
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [repoUrl, setRepoUrl] = useState<string>(() => getStoredRepoUrl());

  const handleRepoChange = (value: string) => {
    setRepoUrl(value);
    setStoredRepoUrl(value);
  };

  const handleDownloadZip = async () => {
    setIsExportingZip(true);
    try {
      await downloadEntrega2ZipPackage();
    } finally {
      setIsExportingZip(false);
    }
  };

  return (
    <div className="space-y-10">
      {/* CABECERA ENTREGA 2 + BOTONES DE EXPORTACIÓN OFICIAL */}
      <section
        id="portada"
        className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat"
      >
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="text-xs font-mono uppercase tracking-widest text-blue-700">
              Entrega 2 · Co-Work Real ("Zero Blind Buttons") · CITEDEF
            </div>
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
              RF-CoPilot: Integración Real con Agente, FastMCP, Skills Progresivas y Freno HITL
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span>Autor: Sergio Rago (ragosergio48@gmail.com)</span>
              <span aria-hidden="true">·</span>
              <span>Laboratorio de Comunicaciones y Telemetría de CITEDEF</span>
              <span aria-hidden="true">·</span>
              <span>Informe 20 carillas A4 + Paquete Técnico (.zip)</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
            <button
              type="button"
              onClick={() => void generateEntrega2Pdf(false, repoUrl)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4" aria-hidden="true" />
              <span>Descargar Informe Entrega 2 (PDF)</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={isExportingZip}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              <Archive className="w-4 h-4" aria-hidden="true" />
              <span>{isExportingZip ? 'Empaquetando .zip...' : 'Descargar Paquete Técnico (.zip)'}</span>
            </button>
          </div>
        </div>

        <div className="no-print border border-slate-200 bg-slate-50 rounded-md p-3.5 flex flex-wrap items-center gap-3">
          <label
            htmlFor="repo-url-input"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 shrink-0"
          >
            <GitBranch className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>URL Repositorio GitHub/GitLab (se imprime en página 1 del PDF):</span>
          </label>
          <input
            id="repo-url-input"
            type="url"
            value={repoUrl}
            onChange={(e) => handleRepoChange(e.target.value)}
            placeholder="https://github.com/tu-usuario/rf-copilot-cowork"
            className="flex-1 min-w-[260px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="border-t border-slate-200 pt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-6 w-56 font-semibold">Ficha Técnica (Entrega 2)</th>
                <th className="py-2 font-semibold">Especificación Operativa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {FICHA_TECNICA_E2.map((item) => (
                <tr key={item.campo}>
                  <td className="py-2.5 pr-6 font-semibold text-slate-900 align-top">
                    {item.campo}
                  </td>
                  <td className="py-2.5 text-slate-700 leading-relaxed align-top">
                    {item.campo.includes('Repositorio')
                      ? `${repoUrl} (código sanitizado, mocks sintéticos y .env excluido)`
                      : item.especificacion}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-6 font-semibold text-slate-900 align-top">
                  Resumen Ejecutivo
                </td>
                <td className="py-2.5 text-slate-700 leading-relaxed align-top">{ABSTRACT_E2}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* PROTOTIPO INTERACTIVO VIVO */}
      <CoWorkConsole />

      {/* SECCIÓN 1: RUPTURA CON ANTI-PATRÓN CRUD + CHATBOT */}
      <section
        id="seccion-1"
        className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat"
      >
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">Sección 1</div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Arquitectura Co-Work Real vs. Anti-Patrón de Botones Ciegos
          </h2>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4 font-semibold w-52">Dimensión</th>
                <th className="py-2.5 pr-4 font-semibold">Anti-Patrón Descartado</th>
                <th className="py-2.5 font-semibold">Diseño Co-Work Real RF-CoPilot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {ZERO_BLIND_BUTTONS_COMPARISON.map((row) => (
                <tr key={row.dimension}>
                  <td className="py-3 pr-4 font-semibold text-slate-900 align-top">
                    {row.dimension}
                  </td>
                  <td className="py-3 pr-4 text-rose-900/90 align-top leading-relaxed">
                    {row.antipatron}
                  </td>
                  <td className="py-3 text-slate-800 align-top leading-relaxed">{row.coworkReal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 pt-2 border-t border-slate-200">
          <h3 className="text-base font-bold text-slate-900">
            Auditoría de Botones Migrados desde Entrega 1 (Filtro Gandalf · Prueba 1)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Acción UI</th>
                  <th className="py-2 pr-4 font-semibold">Entrega 1 (Botón Ciego ELIMINADO)</th>
                  <th className="py-2 pr-4 font-semibold">Entrega 2 (Co-Work ACTIVO)</th>
                  <th className="py-2 font-semibold">Con MCP Apagado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {BOTONES_MIGRADOS_E1_E2.map((b) => (
                  <tr key={b.accionUi}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{b.accionUi}</td>
                    <td className="py-2.5 pr-4 text-rose-900/90">{b.entrega1}</td>
                    <td className="py-2.5 pr-4 font-mono">{b.entrega2}</td>
                    <td className="py-2.5 font-mono font-semibold text-rose-700">{b.mcpApagado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECCIÓN 2 & 3: MOTOR MULTI-PROVEEDOR, BOOTSTRAP Y SKILLS PROGRESIVAS */}
      <section
        id="seccion-2"
        className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat"
      >
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
            Secciones 2 y 3
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Motor Multi-Proveedor Unificado (.env) y Carga Progresiva de Skills
          </h2>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4 font-semibold">Orden</th>
                <th className="py-2 pr-4 font-semibold">Proveedor (SDK OpenAI)</th>
                <th className="py-2 pr-4 font-semibold">Router / Ejecución</th>
                <th className="py-2 pr-4 font-semibold">Costo / Latencia</th>
                <th className="py-2 font-semibold">Condición de Fallback</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              {PROVIDER_MATRIX_E2.map((p) => (
                <tr key={p.prioridad}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {p.prioridad}
                  </td>
                  <td className="py-2.5 pr-4">{p.proveedor}</td>
                  <td className="py-2.5 pr-4 font-mono text-xs">
                    {p.modeloRouter} · {p.modeloEjecucion}
                  </td>
                  <td className="py-2.5 pr-4 text-xs">
                    <div>{p.costo}</div>
                    <div className="text-slate-500">{p.latenciaTipica}</div>
                  </td>
                  <td className="py-2.5 text-xs">{p.condicionFallback}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <CodeArtifactBlock
            title="AGENT_BOOTSTRAP.md"
            languageLabel="Markdown"
            code={AGENT_BOOTSTRAP_TEXT}
          />
          <CodeArtifactBlock
            title="skills/spi-pll-config/SKILL.md"
            languageLabel="YAML + Markdown"
            code={SKILL_SPI_MD_TEXT}
          />
          <CodeArtifactBlock
            title="skills/iq-constellation-diag/SKILL.md"
            languageLabel="YAML + Markdown"
            code={SKILL_IQ_MD_TEXT}
          />
          <CodeArtifactBlock
            title="skills/vhdl-timing-verify/SKILL.md"
            languageLabel="YAML + Markdown"
            code={SKILL_VHDL_MD_TEXT}
          />
        </div>
      </section>

      {/* SECCIÓN 4: CONTRATOS PYDANTIC, FASTMCP Y ARCHIVOS .ENV */}
      <section
        id="seccion-3"
        className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat"
      >
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">Sección 4</div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Servidor FastMCP, Contratos JSON/Pydantic y Configuración .env
          </h2>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <CodeArtifactBlock
            title="mcp_server/server.py (FastMCP + Pydantic)"
            languageLabel="Python 3.11+"
            code={MCP_SERVER_PYTHON_SNIPPET}
          />
          <CodeArtifactBlock
            title="agent_runtime/multi_provider_router.py"
            languageLabel="Python + OpenAI SDK"
            code={MULTI_PROVIDER_PYTHON_SNIPPET}
          />
          <CodeArtifactBlock
            title="schemas/cowork_contracts.json"
            languageLabel="JSON Schema"
            code={SCHEMA_CONTRACTS_E2_TEXT}
          />
          <CodeArtifactBlock
            title=".env.example (Cero Secretos Reales)"
            languageLabel="DOTENV"
            code={ENV_EXAMPLE_E2_TEXT}
          />
        </div>
      </section>

      {/* SECCIÓN 5: EVIDENCIA DE LAS 4 PRUEBAS + ESTRATEGIA + RÚBRICA */}
      <section
        id="seccion-4"
        className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat"
      >
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
            Sección 5
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Evidencia de las 4 Pruebas de Validación, Método Co-Work y Rúbrica (100 pts)
          </h2>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {PRUEBAS_VALIDACION_E2.map((p) => (
            <div key={p.id} className="border border-slate-200 rounded-md p-5 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-blue-700">
                  PRUEBA {p.numero} · {p.puntaje}
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    p.eliminatoria ? 'text-rose-700' : 'text-slate-600'
                  }`}
                >
                  {p.eliminatoria ? 'ELIMINATORIA' : 'OBLIGATORIA'}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{p.titulo}</h3>
              <p className="text-xs text-slate-700 leading-relaxed">{p.objetivo}</p>
              <pre className="text-[11px] font-mono bg-white border border-slate-200 rounded p-2.5 text-slate-800 whitespace-pre-wrap">
                {p.evidenciaSalida}
              </pre>
              <div className="text-xs font-semibold text-emerald-700">{p.resultadoVerificado}</div>
            </div>
          ))}
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4 font-semibold">Paso Co-Work</th>
                <th className="py-2 pr-4 font-semibold">Operador Humano</th>
                <th className="py-2 pr-4 font-semibold">Agente + FastMCP</th>
                <th className="py-2 font-semibold">Garantía Técnica</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700 text-xs">
              {COWORK_WORKFLOW_PHASES.map((f) => (
                <tr key={f.paso}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900">{f.paso}</td>
                  <td className="py-2.5 pr-4">{f.rolHumano}</td>
                  <td className="py-2.5 pr-4">{f.rolAgente}</td>
                  <td className="py-2.5 font-medium text-slate-800">{f.garantiaTecnica}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="overflow-x-auto pt-2">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4 font-semibold">Criterio / Prueba Entrega 2</th>
                <th className="py-2 pr-4 font-semibold text-right w-20">Peso</th>
                <th className="py-2 pr-4 font-semibold">Tipo</th>
                <th className="py-2 font-semibold">Evidencia Implementada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700 text-xs">
              {RUBRICA_ENTREGA_2.map((r) => (
                <tr key={r.prueba}>
                  <td className="py-2.5 pr-4 font-semibold text-slate-900">{r.prueba}</td>
                  <td className="py-2.5 pr-4 font-mono text-right font-semibold text-slate-900 tabular-nums">
                    {r.peso} pts
                  </td>
                  <td className="py-2.5 pr-4 font-mono">{r.tipo}</td>
                  <td className="py-2.5 leading-relaxed">{r.evidenciaSistema}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECCIONES 3.2, 4.2 y 6: TRAZA REACT VERBATIM, AHORRO EMPÍRICO, CIBERSEGURIDAD Y COMPARATIVA */}
      <section className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-8 print-flat">
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
            Secciones 3.2 · 4.2 · 6
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Traza Cruda ReAct, Ahorro Empírico Ollama, Ciberseguridad (4 Vectores) y Herramientas IA
          </h2>
        </header>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Sección 3.2 · Traza Cruda ReAct (THOUGHT → ACTION → OBSERVATION → FINAL ANSWER)
          </h3>
          <pre className="p-4 bg-slate-900 text-slate-100 rounded-md text-xs font-mono whitespace-pre-wrap leading-relaxed">
            {REACT_TRACE_VERBATIM_E2}
          </pre>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Cálculo Empírico de Tokens y Ahorro USD por Sesión (Ollama Local vs Cloud Monolítico)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Escenario</th>
                  <th className="py-2 pr-4 font-semibold">Tokens / Turno</th>
                  <th className="py-2 pr-4 font-semibold">Costo / Turno</th>
                  <th className="py-2 pr-4 font-semibold">100 Turnos</th>
                  <th className="py-2 font-semibold">Balance Empírico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {EMPIRICAL_SAVINGS_E2.map((e) => (
                  <tr key={e.escenario}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{e.escenario}</td>
                    <td className="py-2.5 pr-4 font-mono">{e.tokensPorTurno}</td>
                    <td className="py-2.5 pr-4 font-mono">{e.costoPorTurnoUsd}</td>
                    <td className="py-2.5 pr-4 font-mono">{e.costo100TurnosUsd}</td>
                    <td className="py-2.5">{e.observacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4 pt-2 border-t border-slate-200">
          <h3 className="text-base font-bold text-slate-900">
            Sección 3.3 · Evidencia Empírica en Vivo: Ollama Local en 127.0.0.1:11434 ($0 USD)
          </h3>
          <p className="text-xs text-slate-700 leading-relaxed">
            Ejecución real verificada sobre equipo CPU de 1,79 GB RAM (antiX Linux) con{' '}
            <code className="font-mono text-slate-900">ollama/qwen2.5:0.5b</code> respondiendo en{' '}
            <code className="font-mono text-slate-900">http://127.0.0.1:11434/v1</code>, ahorro medido de 4.433 tokens (91%) y asiento real{' '}
            <code className="font-mono text-slate-900">chk_1bb4ea25da</code> guardado en{' '}
            <code className="font-mono text-slate-900">audit_trace.jsonl</code>.
          </p>
          <div className="border border-slate-300 rounded-md overflow-hidden bg-slate-950">
            <img
              src="/assets/aistudio/Ollama_local_en_vivo_aprobada_651647ef.jpg"
              alt="Captura real de terminal ejecutando npm run test:ollama -- --record contra Ollama local en 127.0.0.1:11434 con qwen2.5:0.5b"
              className="w-full h-auto block"
            />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {LIVE_OLLAMA_EVIDENCE_E2.map((row) => (
                  <tr key={row.campo}>
                    <td className="py-2 pr-4 font-semibold text-slate-900 w-64">{row.campo}</td>
                    <td className="py-2 font-mono">{row.valor}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-700" aria-hidden="true" />
            <span>Sección 4.2 · Matriz de Ciberseguridad Agéntica (4 Vectores + Kill-Switch)</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Vector</th>
                  <th className="py-2 pr-4 font-semibold">Amenaza</th>
                  <th className="py-2 pr-4 font-semibold">Contramedida Implementada</th>
                  <th className="py-2 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {CYBERSECURITY_MATRIX_E2.map((c) => (
                  <tr key={c.vector}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{c.vector}</td>
                    <td className="py-2.5 pr-4">{c.amenaza}</td>
                    <td className="py-2.5 pr-4">{c.mitigacion}</td>
                    <td className="py-2.5 font-mono font-semibold text-emerald-700">{c.estado}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Sección 6 · Tabla Comparativa de Herramientas IA y Runtime de Desarrollo
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4 font-semibold">Herramienta / Runtime</th>
                  <th className="py-2 pr-4 font-semibold">Rol en RF-CoPilot</th>
                  <th className="py-2 pr-4 font-semibold">Costo</th>
                  <th className="py-2 pr-4 font-semibold">Ventaja Clave</th>
                  <th className="py-2 font-semibold">Limitación Acotada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {DEV_TOOLS_COMPARISON_E2.map((d) => (
                  <tr key={d.herramienta}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">{d.herramienta}</td>
                    <td className="py-2.5 pr-4">{d.rolEnProyecto}</td>
                    <td className="py-2.5 pr-4 font-mono">{d.costo}</td>
                    <td className="py-2.5 pr-4">{d.ventajaClave}</td>
                    <td className="py-2.5">{d.limitacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* SECCIÓN 7 · MEJORAS VERIFICADAS TRAS DEVOLUCIÓN DOCENTE (84 -> 100) */}
      <section className="bg-white border border-slate-200 rounded-md p-8 md:p-10 space-y-6 print-flat">
        <header className="border-b border-slate-200 pb-4">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
            Endurecimiento Post-Devolución (5 Brechas Resueltas)
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            Suite Python (pytest), Failover Ollama→Groq, SemVer, TLS/Vault y WebSockets
          </h2>
        </header>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900">
            1. Escenario de Caída de Ollama → Conmutación Automática a Groq (Log Verbatim)
          </h3>
          <pre className="p-4 bg-slate-900 text-slate-100 rounded-md text-xs font-mono whitespace-pre-wrap leading-relaxed">
            {FALLBACK_OLLAMA_TO_GROQ_LOG_E2}
          </pre>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              2. Versionado Semántico de Skills (Orquestador v2.1.0)
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-300 uppercase tracking-wider text-slate-500">
                  <th className="py-1.5 pr-3 font-semibold">Componente</th>
                  <th className="py-1.5 pr-3 font-semibold">Versión</th>
                  <th className="py-1.5 font-semibold">Compatibilidad</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {SKILL_COMPATIBILITY_POLICY_E2.map((row) => (
                  <tr key={row.componente}>
                    <td className="py-2 pr-3 font-mono text-[11px] font-semibold text-slate-900">
                      {row.componente}
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px]">{row.version}</td>
                    <td className="py-2 text-[11px]">{row.regla}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              3. Seguridad de Cadena de Suministro (TLS + Secret Managers)
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {SUPPLY_CHAIN_SECURITY_E2.map((row) => (
                  <tr key={row.control}>
                    <td className="py-2 pr-3 font-semibold text-slate-900 align-top w-44">
                      {row.control}
                    </td>
                    <td className="py-2 text-[11px] leading-relaxed">{row.implementacion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-200">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              4. Colaboración Multi-Operador en Tiempo Real (WebSocket /ws/cowork)
            </h3>
            <table className="w-full text-left border-collapse text-xs">
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {MULTI_OPERATOR_COLLAB_E2.map((row) => (
                  <tr key={row.capa}>
                    <td className="py-2 pr-3 font-semibold text-slate-900 w-44">{row.capa}</td>
                    <td className="py-2 text-[11px]">{row.detalle}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              5. Pruebas Automatizadas Python (FastMCP + Pydantic)
            </h3>
            <div className="border border-slate-200 bg-slate-50 rounded-md p-4 text-xs text-slate-700 leading-relaxed">
              {PYTEST_SUITE_SUMMARY_E2}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
