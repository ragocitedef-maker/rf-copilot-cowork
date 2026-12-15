import { useMemo, useState } from 'react';
import { DRY_RUN_SCENARIOS } from '../data/specData';

export function TokenBudgetSimulator() {
  const [maxIterations, setMaxIterations] = useState<number>(3);
  const [ragChunks, setRagChunks] = useState<number>(3);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(DRY_RUN_SCENARIOS[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  const budgetStats = useMemo(() => {
    const routerTokens = 1100;
    const workerBaseTokens = 2100 + ragChunks * 360;
    const toolIoTokens = 900;
    const criticTokens = 2400;
    const synthTokens = 1400;

    const perIterationCost = workerBaseTokens + toolIoTokens + criticTokens;
    const worstCaseTotal = routerTokens + maxIterations * perIterationCost + synthTokens;
    const hardCap = 25000;
    const marginPercent = Math.round(((hardCap - worstCaseTotal) / hardCap) * 100);
    // Weighted blended cost (Tier 1 SLM + Tier 2 Flash + Tier 3 Reasoning on Critic)
    const estimatedUsdPerInvocation =
      (routerTokens * 0.0001 +
        maxIterations * (workerBaseTokens + toolIoTokens) * 0.00035 +
        maxIterations * criticTokens * 0.0025 +
        synthTokens * 0.00035) /
      1000;

    return {
      routerTokens,
      workerBaseTokens,
      toolIoTokens,
      criticTokens,
      synthTokens,
      perIterationCost,
      worstCaseTotal,
      hardCap,
      marginPercent,
      estimatedUsdPerInvocation,
    };
  }, [maxIterations, ragChunks]);

  const activeScenario =
    DRY_RUN_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? DRY_RUN_SCENARIOS[0];
  const currentStep = activeScenario.steps[activeStepIndex] ?? activeScenario.steps[0];

  const handleScenarioChange = (scenarioId: string) => {
    setSelectedScenarioId(scenarioId);
    setActiveStepIndex(0);
  };

  return (
    <div className="space-y-8">
      {/* Interactive Worst-Case Budget Calculator */}
      <div className="border border-slate-200 rounded-md bg-white p-5 print-avoid-break">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-3 mb-5">
          <div>
            <h4 className="text-base font-semibold text-slate-900">
              Simulador de Presupuesto de Tokens en Peor Escenario (Worst-Case Token Cost)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Fórmula: C_worst = T_router + k_max × (T_worker + T_tool + T_critic) + T_synth
            </p>
          </div>
          <div className="text-right font-mono tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              {budgetStats.worstCaseTotal.toLocaleString('es-AR')}
            </span>
            <span className="text-xs text-slate-500 ml-1.5">tokens máx.</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6 no-print">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
              <label htmlFor="kmax-slider">Límite de iteraciones del Critic (Hard Stop k_max)</label>
              <span className="font-mono tabular-nums font-semibold text-blue-700">
                k_max = {maxIterations}
              </span>
            </div>
            <input
              id="kmax-slider"
              type="range"
              min={1}
              max={5}
              step={1}
              value={maxIterations}
              onChange={(e) => setMaxIterations(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>1 (Estricto)</span>
              <span>3 (Recomendado)</span>
              <span>5 (Riesgo techo)</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
              <label htmlFor="rag-slider">Fragmentos RAG recuperados de pgvector (top-k)</label>
              <span className="font-mono tabular-nums font-semibold text-blue-700">
                {ragChunks} chunks ({ragChunks * 360} tok)
              </span>
            </div>
            <input
              id="rag-slider"
              type="range"
              min={1}
              max={6}
              step={1}
              value={ragChunks}
              onChange={(e) => setRagChunks(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-1">
              <span>1 chunk</span>
              <span>3 chunks (Óptimo)</span>
              <span>6 chunks</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-slate-100 pt-4">
          <div>
            <div className="text-xs text-slate-500">Costo por ciclo Worker+Critic</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {budgetStats.perIterationCost.toLocaleString('es-AR')} <span className="text-xs font-normal text-slate-500">tok</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Techo Circuit Breaker</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              {budgetStats.hardCap.toLocaleString('es-AR')} <span className="text-xs font-normal text-slate-500">tok</span>
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Estado respecto al límite</div>
            <div
              className={`text-sm font-semibold font-mono tabular-nums mt-1 ${
                budgetStats.worstCaseTotal <= budgetStats.hardCap
                  ? 'text-emerald-700'
                  : 'text-rose-700'
              }`}
            >
              {budgetStats.worstCaseTotal <= budgetStats.hardCap
                ? `● Acotado (+${budgetStats.marginPercent}% margen)`
                : `▲ Excede techo (${Math.abs(budgetStats.marginPercent)}%)`}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Costo estimado (peor caso)</div>
            <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
              ${budgetStats.estimatedUsdPerInvocation.toFixed(4)} <span className="text-xs font-normal text-slate-500">USD</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Execution Trace Stepper (Dry-Run Validation) */}
      <div className="border border-slate-200 rounded-md bg-white p-5 print-avoid-break">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3 mb-4">
          <div>
            <h4 className="text-base font-semibold text-slate-900">
              Traza de Ejecución Validada (Simulación Paso a Paso en Banco RF)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Demostración de prevención de bucles, rechazo del Critic y compuerta HITL en casos reales del demostrador.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md no-print">
            {DRY_RUN_SCENARIOS.map((scenario, idx) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => handleScenarioChange(scenario.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedScenarioId === scenario.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Caso {idx + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded p-3 space-y-1">
          <div className="font-semibold text-slate-900">{activeScenario.title}</div>
          <div>
            <span className="font-medium text-slate-600">Consulta del operador: </span>
            &ldquo;{activeScenario.studentPrompt}&rdquo;
          </div>
          <div className="font-mono text-[11px] text-slate-500">
            Entorno: {activeScenario.hardwareContext} · Resultado: {activeScenario.outcome}
          </div>
        </div>

        {/* Step selector buttons on screen */}
        <div className="flex flex-wrap items-center gap-2 mb-4 no-print">
          {activeScenario.steps.map((s, idx) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setActiveStepIndex(idx)}
              className={`px-3 py-1.5 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeStepIndex === idx
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              Paso {s.step}: {s.node.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Highlighted active step on screen */}
        <div className="no-print border border-slate-200 rounded p-4 bg-slate-50/70 mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="text-sm font-semibold text-slate-900">
              Paso {currentStep.step} · {currentStep.node}
            </div>
            <div className="text-xs font-mono text-slate-600">
              {currentStep.tier} · Veredicto: <span className="font-semibold text-slate-900">{currentStep.verdict}</span>
            </div>
          </div>
          <p className="text-sm text-slate-700 mb-2">{currentStep.action}</p>
          <div className="font-mono text-xs text-slate-800 bg-white border border-slate-200 rounded px-3 py-2 mb-2">
            {currentStep.payloadSummary}
          </div>
          <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-600">
            <span>Entrada: {currentStep.tokensIn} tok</span>
            <span aria-hidden="true">·</span>
            <span>Salida: {currentStep.tokensOut} tok</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-900">
              Acumulado: {currentStep.cumulativeTokens.toLocaleString('es-AR')} / 25.000 tok
            </span>
          </div>
        </div>

        {/* Full Trace Table (Always visible & prints cleanly) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                <th className="py-2 pr-3">Paso</th>
                <th className="py-2 pr-3">Nodo del Grafo</th>
                <th className="py-2 pr-3">Acción / Payload</th>
                <th className="py-2 pr-3">Veredicto</th>
                <th className="py-2 text-right">Acumulado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeScenario.steps.map((s, idx) => (
                <tr
                  key={s.step}
                  onClick={() => setActiveStepIndex(idx)}
                  className={`cursor-pointer transition-colors ${
                    activeStepIndex === idx ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2 pr-3 font-mono tabular-nums text-slate-600">0{s.step}</td>
                  <td className="py-2 pr-3 font-medium text-slate-900 whitespace-nowrap">{s.node}</td>
                  <td className="py-2 pr-3 text-slate-700">{s.payloadSummary}</td>
                  <td className="py-2 pr-3 font-mono whitespace-nowrap text-slate-800">{s.verdict}</td>
                  <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {s.cumulativeTokens.toLocaleString('es-AR')} tok
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
