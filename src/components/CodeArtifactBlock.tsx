import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeArtifactBlockProps {
  title: string;
  languageLabel: string;
  code: string;
}

export function CodeArtifactBlock({ title, languageLabel, code }: CodeArtifactBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-md bg-slate-50 overflow-hidden print-avoid-break">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-100 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
          <span className="font-semibold text-slate-900 truncate">{title}</span>
          <span aria-hidden="true" className="text-slate-400">·</span>
          <span className="font-mono text-slate-500 whitespace-nowrap shrink-0">{languageLabel}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono leading-relaxed text-slate-800 overflow-x-auto whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}
