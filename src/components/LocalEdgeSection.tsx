import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  LORA_OPTIMIZATION_TABLE,
  RF_DPO_PAIRS,
  RF_MODELFILE_TEXT,
  RF_SFT_DATASET_JSONL,
  UNSLOTH_TRAINING_SNIPPET,
} from '../data/loraSpecData';
import { CodeArtifactBlock } from './CodeArtifactBlock';

export function LocalEdgeSection() {
  const [activeArtifact, setActiveArtifact] = useState<'modelfile' | 'dataset' | 'unsloth'>('modelfile');

  const handleDownloadJsonl = () => {
    const blob = new Blob([RF_SFT_DATASET_JSONL], { type: 'application/jsonl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dataset_rf_copilot_clase7.jsonl';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPy = () => {
    const blob = new Blob([UNSLOTH_TRAINING_SNIPPET], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'train_rf_copilot_qlora.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="seccion-7"
      className="bg-white border border-slate-200 rounded-md p-8 md:p-12 space-y-8 print-flat print-break-before"
    >
      <header className="border-b border-slate-200 pb-4">
        <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
          Sección 7 · Extensión Edge Soberana
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">
          Despliegue en Notebook de Bajos Recursos (QLoRA, DPO, Poda de Idiomas y GGUF)
        </h2>
      </header>

      <p className="text-sm md:text-base text-slate-700 leading-relaxed">
        Para ejecutar <strong>RF-CoPilot</strong> íntegramente dentro de una notebook estándar de bajos recursos en el Laboratorio de CITEDEF (sin GPU dedicada y con confidencialidad local de datos), se adopta la arquitectura de <strong>adelgazamiento quirúrgico</strong>: entrenamiento rápido mediante <strong>QLoRA (4-bit NF4)</strong> en GPU T4 gratuita (Colab/Kaggle), alineación por preferencias <strong>DPO</strong>, poda de vocabulario multilingüe y compilación en formato <strong>GGUF Q4_K_M</strong> sobre <strong>Ollama CPU (<span className="font-mono text-xs">num_gpu 0</span>)</strong>.
      </p>

      {/* Hardware Envelope KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border border-slate-200 rounded-md p-4 bg-slate-50/70 print-avoid-break">
        <div>
          <div className="text-xs text-slate-500">Modelo Base Cuantizado</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            Qwen2.5-3B
          </div>
          <div className="text-[11px] font-mono text-slate-500">Solo texto · GGUF Q4_K_M</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Huella en RAM (Notebook)</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            ~1.9 GB
          </div>
          <div className="text-[11px] font-mono text-slate-500">0% GPU · CPU DDR4/DDR5</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Tamaño Adaptador LoRA</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            ~38 MB
          </div>
          <div className="text-[11px] font-mono text-slate-500">Rango r=16 · &lt; 1% pesos</div>
        </div>
        <div>
          <div className="text-xs text-slate-500">Costo de Inferencia Local</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
            $0.00 USD
          </div>
          <div className="text-[11px] font-mono text-slate-500">100% Offline en CITEDEF</div>
        </div>
      </div>

      {/* Optimization Matrix */}
      <div className="overflow-x-auto print-avoid-break">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-300 text-xs uppercase tracking-wider text-slate-500">
              <th className="py-2.5 pr-4 font-semibold w-56">Técnica / Etapa</th>
              <th className="py-2.5 pr-4 font-semibold">Aplicación en RF-CoPilot</th>
              <th className="py-2.5 font-semibold">Beneficio en Notebook de Bajos Recursos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-700">
            {LORA_OPTIMIZATION_TABLE.map((row) => (
              <tr key={row.tecnica}>
                <td className="py-3 pr-4 font-semibold text-slate-900 align-top">{row.tecnica}</td>
                <td className="py-3 pr-4 leading-relaxed align-top">{row.aplicacionRfCopilot}</td>
                <td className="py-3 leading-relaxed align-top">{row.impactoNotebook}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* DPO Constitutional Alignment Examples */}
      <div className="space-y-3 print-avoid-break">
        <h3 className="text-lg font-semibold text-slate-900">
          7.1 Pares de Alineación DPO (Direct Preference Optimization) para Seguridad RF
        </h3>
        <p className="text-sm text-slate-700 leading-relaxed">
          Para evitar que el SLM local alucine palabras SPI o apruebe configuraciones inseguras, el adaptador se alinea mediante DPO sin requerir un segundo modelo juez en memoria:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RF_DPO_PAIRS.map((pair) => (
            <div
              key={pair.id}
              className="border border-slate-200 rounded-md p-4 bg-slate-50/50 space-y-2.5 text-xs"
            >
              <div className="font-semibold text-slate-900">{pair.escenario}</div>
              <div className="text-slate-600">
                <span className="font-semibold">Prompt: </span>
                {pair.prompt}
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5">
                <div className="font-mono font-semibold text-emerald-800 mb-1">
                  ● Respuesta Elegida (Chosen)
                </div>
                <div className="font-mono text-emerald-950 break-all">{pair.elegida}</div>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded p-2.5">
                <div className="font-mono font-semibold text-rose-800 mb-1">
                  ✖ Respuesta Rechazada (Rejected)
                </div>
                <div className="font-mono text-rose-950 break-words">{pair.rechazada}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Artifact Switcher (Screen) + Print All */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3 no-print">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            <button
              type="button"
              onClick={() => setActiveArtifact('modelfile')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeArtifact === 'modelfile'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Modelfile Ollama (CPU)
            </button>
            <button
              type="button"
              onClick={() => setActiveArtifact('dataset')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeArtifact === 'dataset'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Dataset SFT (.jsonl)
            </button>
            <button
              type="button"
              onClick={() => setActiveArtifact('unsloth')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeArtifact === 'unsloth'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Script QLoRA + GGUF
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadJsonl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Descargar .jsonl</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Descargar .py</span>
            </button>
          </div>
        </div>

        <div className="no-print">
          {activeArtifact === 'modelfile' && (
            <CodeArtifactBlock
              title="Modelfile Optimizado para Notebook Sin GPU (Ollama CPU)"
              languageLabel="Ollama Modelfile (num_gpu 0)"
              code={RF_MODELFILE_TEXT}
            />
          )}
          {activeArtifact === 'dataset' && (
            <CodeArtifactBlock
              title="Ejemplos de Entrenamiento SFT para Colab / Kaggle (JSONL)"
              languageLabel="JSONL (Formato Único RF-CoPilot)"
              code={RF_SFT_DATASET_JSONL}
            />
          )}
          {activeArtifact === 'unsloth' && (
            <CodeArtifactBlock
              title="Pipeline Unsloth QLoRA (4-bit) + Poda de Vocabulario + Exportación GGUF"
              languageLabel="Python (Tesla T4 Colab / Kaggle)"
              code={UNSLOTH_TRAINING_SNIPPET}
            />
          )}
        </div>
      </div>
    </section>
  );
}
