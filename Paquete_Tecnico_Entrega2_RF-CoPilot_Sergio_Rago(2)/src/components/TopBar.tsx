import { BookOpen, FileDown } from 'lucide-react';

interface TopBarProps {
  onPrint: () => void;
  onDownloadStudyGuide: () => void;
  activeMode?: 'entrega2' | 'entrega1';
}

export function TopBar({ onPrint, onDownloadStudyGuide, activeMode = 'entrega2' }: TopBarProps) {
  const navLinks =
    activeMode === 'entrega2'
      ? [
          { href: '#cowork-console', label: 'Consola Co-Work' },
          { href: '#seccion-1', label: 'Zero Blind Buttons' },
          { href: '#seccion-2', label: 'Skills & Multi-LLM' },
          { href: '#seccion-3', label: 'FastMCP' },
          { href: '#seccion-4', label: '4 Pruebas' },
        ]
      : [
          { href: '#portada', label: 'Ficha Técnica' },
          { href: '#seccion-1', label: 'Justificación' },
          { href: '#seccion-2', label: 'Topología' },
          { href: '#seccion-3', label: 'Memoria' },
          { href: '#seccion-4', label: 'Presupuesto' },
        ];

  return (
    <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1140px] mx-auto px-6 py-3.5 flex items-center justify-between gap-6">
        <a
          href="#portada"
          className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          RF-CoPilot
        </a>

        <nav
          aria-label="Secciones del documento"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={onDownloadStudyGuide}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Guía de Estudio PDF</span>
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Descargar PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
