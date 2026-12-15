import { useState } from 'react';
import { GRAPH_NODES, MERMAID_GRAPH_CODE, type GraphNodeSpec } from '../data/specData';
import { CodeArtifactBlock } from './CodeArtifactBlock';

export function StateGraphInteractive() {
  const [selectedNodeId, setSelectedNodeId] = useState<string>('Supervisor_Router');
  const [showMermaidCode, setShowMermaidCode] = useState<boolean>(false);

  const selectedNode: GraphNodeSpec =
    GRAPH_NODES.find((node) => node.id === selectedNodeId) ?? GRAPH_NODES[0];

  const getNodeStyle = (id: string) => {
    const isSelected = selectedNodeId === id;
    if (isSelected) {
      return {
        fill: '#eff6ff',
        stroke: '#1d4ed8',
        strokeWidth: 2,
        textColor: '#1e3a8a',
      };
    }
    if (id === 'Hard_Stop_Escalation') {
      return {
        fill: '#fef2f2',
        stroke: '#dc2626',
        strokeWidth: 1.25,
        textColor: '#991b1b',
      };
    }
    if (id === 'HITL_Hardware_Gate') {
      return {
        fill: '#ecfdf5',
        stroke: '#059669',
        strokeWidth: 1.25,
        textColor: '#065f46',
      };
    }
    if (id === 'Critic_Evaluator') {
      return {
        fill: '#fffbeb',
        stroke: '#d97706',
        strokeWidth: 1.25,
        textColor: '#92400e',
      };
    }
    return {
      fill: '#ffffff',
      stroke: '#94a3b8',
      strokeWidth: 1.25,
      textColor: '#0f172a',
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3 no-print">
        <p className="text-xs text-slate-600">
          Seleccione un nodo del grafo de estados para inspeccionar sus herramientas tipadas, límites de acción y contrato JSON.
        </p>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md shrink-0">
          <button
            type="button"
            onClick={() => setShowMermaidCode(false)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !showMermaidCode
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Diagrama Interactivo
          </button>
          <button
            type="button"
            onClick={() => setShowMermaidCode(true)}
            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showMermaidCode
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Código Mermaid
          </button>
        </div>
      </div>

      {!showMermaidCode ? (
        <div className="border border-slate-200 rounded-md bg-white p-4 overflow-x-auto print-avoid-break">
          <svg
            viewBox="0 0 960 440"
            className="w-full min-w-[720px] h-auto select-none"
            role="img"
            aria-label="Diagrama de máquina de estados agéntica RF-CoPilot"
          >
            <defs>
              <marker
                id="arrow-slate"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
              <marker
                id="arrow-amber"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#b45309" />
              </marker>
              <marker
                id="arrow-red"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker
                id="arrow-emerald"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
              </marker>
            </defs>

            {/* Start Circle */}
            <circle cx="42" cy="190" r="14" fill="#0f172a" />
            <text x="42" y="220" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="JetBrains Mono, monospace">
              START
            </text>
            <line x1="56" y1="190" x2="108" y2="190" stroke="#475569" strokeWidth="1.5" markerEnd="url(#arrow-slate)" />

            {/* Supervisor -> Workers */}
            <path d="M 270 168 L 350 75" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <path d="M 270 190 L 350 190" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <path d="M 270 212 L 350 305" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />

            {/* Workers -> Critic */}
            <path d="M 555 75 L 628 168" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <path d="M 555 190 L 628 190" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <path d="M 555 305 L 628 212" fill="none" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />

            {/* Critic REVISE feedback loop back to Supervisor */}
            <path
              d="M 710 148 L 710 24 L 190 24 L 190 148"
              fill="none"
              stroke="#b45309"
              strokeWidth="1.5"
              strokeDasharray="5 4"
              markerEnd="url(#arrow-amber)"
            />
            <rect x="368" y="12" width="180" height="20" rx="3" fill="#fffbeb" stroke="#fcd34d" strokeWidth="1" />
            <text x="458" y="26" textAnchor="middle" fontSize="10" fontWeight="600" fill="#92400e" fontFamily="JetBrains Mono, monospace">
              REVISE [iter &lt; 3 &amp; hash_nuevo]
            </text>

            {/* Critic -> HITL Gate (APPROVE) */}
            <path d="M 780 175 L 828 115" fill="none" stroke="#059669" strokeWidth="1.6" markerEnd="url(#arrow-emerald)" />
            <text x="802" y="130" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#065f46" fontFamily="JetBrains Mono, monospace">
              APPROVE
            </text>

            {/* Critic -> Hard Stop (iter >= 3) */}
            <path d="M 780 208 L 828 282" fill="none" stroke="#dc2626" strokeWidth="1.6" markerEnd="url(#arrow-red)" />
            <text x="790" y="265" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#991b1b" fontFamily="JetBrains Mono, monospace">
              iter &gt;= 3
            </text>

            {/* HITL & HardStop -> END */}
            <line x1="888" y1="150" x2="888" y2="178" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <line x1="888" y1="268" x2="888" y2="218" stroke="#475569" strokeWidth="1.4" markerEnd="url(#arrow-slate)" />
            <circle cx="888" cy="198" r="13" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <circle cx="888" cy="198" r="7" fill="#0f172a" />
            <text x="926" y="202" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="JetBrains Mono, monospace">
              END
            </text>

            {/* Node: Supervisor */}
            {(() => {
              const st = getNodeStyle('Supervisor_Router');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Supervisor_Router')}
                >
                  <rect
                    x="110"
                    y="150"
                    width="160"
                    height="80"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="190" y="176" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={st.textColor}>
                    Supervisor / Router
                  </text>
                  <text x="190" y="194" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="JetBrains Mono, monospace">
                    Tier 1 · SLM
                  </text>
                  <text x="190" y="212" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    Planifica &amp; Enruta JSON
                  </text>
                </g>
              );
            })()}

            {/* Node: Worker SPI PLL */}
            {(() => {
              const st = getNodeStyle('Worker_SPI_PLL');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Worker_SPI_PLL')}
                >
                  <rect
                    x="352"
                    y="40"
                    width="203"
                    height="72"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="453" y="65" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={st.textColor}>
                    Worker SPI / PLL
                  </text>
                  <text x="453" y="82" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="JetBrains Mono, monospace">
                    calc_adf4360_latches()
                  </text>
                  <text x="453" y="98" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    ADF4360-1 · 24-bit Latches
                  </text>
                </g>
              );
            })()}

            {/* Node: Worker IQ Diag */}
            {(() => {
              const st = getNodeStyle('Worker_IQ_Diag');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Worker_IQ_Diag')}
                >
                  <rect
                    x="352"
                    y="154"
                    width="203"
                    height="72"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="453" y="179" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={st.textColor}>
                    Worker Constelación I/Q
                  </text>
                  <text x="453" y="196" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="JetBrains Mono, monospace">
                    diagnose_iq_impairment()
                  </text>
                  <text x="453" y="212" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    AD9761 + Modulador AD8349
                  </text>
                </g>
              );
            })()}

            {/* Node: Worker VHDL Timing */}
            {(() => {
              const st = getNodeStyle('Worker_VHDL_Timing');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Worker_VHDL_Timing')}
                >
                  <rect
                    x="352"
                    y="268"
                    width="203"
                    height="72"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="453" y="293" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={st.textColor}>
                    Worker Timing VHDL
                  </text>
                  <text x="453" y="310" textAnchor="middle" fontSize="9.5" fill="#475569" fontFamily="JetBrains Mono, monospace">
                    check_spartan3e_timing()
                  </text>
                  <text x="453" y="326" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    Nexys 2 · IQWR / Baud Rate
                  </text>
                </g>
              );
            })()}

            {/* Node: Critic Evaluator */}
            {(() => {
              const st = getNodeStyle('Critic_Evaluator');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Critic_Evaluator')}
                >
                  <rect
                    x="630"
                    y="150"
                    width="150"
                    height="80"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="705" y="176" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={st.textColor}>
                    Critic / Evaluador
                  </text>
                  <text x="705" y="194" textAnchor="middle" fontSize="10" fill="#475569" fontFamily="JetBrains Mono, monospace">
                    Tier 3 · Reasoning
                  </text>
                  <text x="705" y="212" textAnchor="middle" fontSize="9.5" fill="#64748b">
                    Audita vs. Datasheets
                  </text>
                </g>
              );
            })()}

            {/* Node: HITL Hardware Gate */}
            {(() => {
              const st = getNodeStyle('HITL_Hardware_Gate');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('HITL_Hardware_Gate')}
                >
                  <rect
                    x="822"
                    y="70"
                    width="130"
                    height="80"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="887" y="96" textAnchor="middle" fontSize="11" fontWeight="700" fill={st.textColor}>
                    HITL Gate
                  </text>
                  <text x="887" y="114" textAnchor="middle" fontSize="9.5" fill="#065f46" fontFamily="JetBrains Mono, monospace">
                    Aprobación Física
                  </text>
                  <text x="887" y="131" textAnchor="middle" fontSize="9" fill="#047857">
                    Antes de SPI / JTAG
                  </text>
                </g>
              );
            })()}

            {/* Node: Hard Stop */}
            {(() => {
              const st = getNodeStyle('Hard_Stop_Escalation');
              return (
                <g
                  className="cursor-pointer"
                  onClick={() => setSelectedNodeId('Hard_Stop_Escalation')}
                >
                  <rect
                    x="822"
                    y="270"
                    width="130"
                    height="80"
                    rx="6"
                    fill={st.fill}
                    stroke={st.stroke}
                    strokeWidth={st.strokeWidth}
                  />
                  <text x="887" y="296" textAnchor="middle" fontSize="11" fontWeight="700" fill={st.textColor}>
                    Hard Stop (k=3)
                  </text>
                  <text x="887" y="314" textAnchor="middle" fontSize="9.5" fill="#991b1b" fontFamily="JetBrains Mono, monospace">
                    Circuit Breaker
                  </text>
                  <text x="887" y="331" textAnchor="middle" fontSize="9" fill="#b91c1c">
                    Escala a Jefe Lab
                  </text>
                </g>
              );
            })()}

            {/* Grounding Note Footer inside SVG */}
            <text x="16" y="420" fontSize="10" fill="#64748b" fontFamily="JetBrains Mono, monospace">
              Memoria Híbrida acoplada: Working State (LangGraph) + Episódica RAG (pgvector Datasheets) + Transaccional DWH (PostgreSQL)
            </text>
          </svg>
        </div>
      ) : (
        <CodeArtifactBlock
          title="Especificación Formal del Grafo de Estados"
          languageLabel="Mermaid stateDiagram-v2"
          code={MERMAID_GRAPH_CODE}
        />
      )}

      {/* Node Inspector Panel (screen interactive, also clean in print) */}
      <div className="border border-slate-200 rounded-md bg-white p-5 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
          <div>
            <div className="text-xs text-slate-500 font-mono">
              Nodo inspeccionado · {selectedNode.roleType} · {selectedNode.modelTier}
            </div>
            <h4 className="text-base font-semibold text-slate-900 mt-0.5">{selectedNode.label}</h4>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
            <span>SLA máx.: {selectedNode.maxLatencyMs} ms</span>
            <span aria-hidden="true">·</span>
            <span>Salida máx.: {selectedNode.maxTokensOut} tokens</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Responsabilidad Operativa
              </div>
              <p>{selectedNode.responsabilidad}</p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Límites Estrictos de Acción
              </div>
              <p>{selectedNode.limitesAccion}</p>
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Herramientas Tipadas Permitidas
              </div>
              <div className="font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded px-3 py-2">
                {selectedNode.tools.join('  |  ')}
              </div>
            </div>
          </div>

          <CodeArtifactBlock
            title={`Contrato JSON · ${selectedNode.contractName}`}
            languageLabel="JSON Schema Payload"
            code={selectedNode.contractSample}
          />
        </div>
      </div>

      {/* Print-only Mermaid block so exported PDF includes both diagram and Mermaid syntax */}
      <div className="hidden print-only">
        <CodeArtifactBlock
          title="Código Fuente del Diagrama de Estados (Mermaid)"
          languageLabel="stateDiagram-v2"
          code={MERMAID_GRAPH_CODE}
        />
      </div>
    </div>
  );
}
