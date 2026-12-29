import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  History,
  Layers,
  Lock,
  OctagonX,
  Power,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Unlock,
  Users,
  XCircle,
} from 'lucide-react';

type ResourceKey = 'adf4360-1' | 'ad9761' | 'ad8349' | 'nexys2';

interface ProviderStatus {
  name: string;
  base_url: string;
  router_model: string;
  exec_model: string;
  key_configured: boolean;
  mode: string;
}

interface DiffRow {
  campo: string;
  valor_actual: string;
  valor_propuesto: string;
}

interface JsonPatchOp {
  op: string;
  path: string;
  value: unknown;
}

interface AuditEntry {
  timestamp_utc: string;
  stage?: string;
  checkpoint_id: string;
  proposal_id?: string;
  selected_ids?: string[];
  skill_loaded?: string;
  mcp_tool?: string;
  provider_used?: string;
  hitl_decision?: string;
  operator_id?: string;
  reviewed_by?: string;
  status: string;
  reason?: string;
  state_hash?: string;
}

interface ConnectedOperator {
  client_id: string;
  operator_id: string;
  connected_at: string;
}

interface ResourceLock {
  resource_key: ResourceKey;
  operator_id: string;
  acquired_at: string;
  expires_at: string;
}

interface SkillCompatSummary {
  orchestrator_version: string;
  required_range: string;
  all_compatible: boolean;
  skills: Array<{ id: string; version: string | null; compatible: boolean }>;
}

interface HitlStageResponse {
  status: 'HITL_INTERRUPT_WAIT';
  checkpoint_id: string;
  resource_uri: string;
  skill_loaded: string;
  skill_version?: string | null;
  orchestrator_version?: string;
  candidate_skills?: string[];
  multi_domain_warning?: string | null;
  skill_markdown: string;
  token_comparison: {
    progressive_skill_tokens: number;
    monolithic_prompt_tokens: number;
    tokens_saved?: number;
    savings_pct: number;
    estimated_usd_saved_per_turn?: number;
    ollama_local_cost_usd?: number;
  };
  mcp_tool: string;
  provider_used: string;
  latency_ms?: number;
  recursion_limit?: number;
  execution_timeout_ms?: number;
  llm_reasoning?: string | null;
  react_trace?: string;
  fallback_attempts: Array<{ provider: string; status: string; model?: string }>;
  plan: string[];
  diff_rows: DiffRow[];
  json_patch: JsonPatchOp[];
  hardware_mutated: boolean;
}

const RESOURCE_META: Array<{ id: ResourceKey; title: string; uri: string; subtitle: string }> = [
  {
    id: 'adf4360-1',
    title: 'PLL/VCO ADF4360-1',
    uri: 'rf://hardware/adf4360-1',
    subtitle: 'Sintetizador SPI 24-bit · Latches R/Ctrl/N',
  },
  {
    id: 'ad9761',
    title: 'DAC Dual AD9761',
    uri: 'rf://hardware/ad9761',
    subtitle: 'Bus multiplexado 10-bit · Offset DC & IQWR',
  },
  {
    id: 'ad8349',
    title: 'Modulador AD8349',
    uri: 'rf://hardware/ad8349',
    subtitle: 'Cuadratura directa RF · EVM% y Fuga LO',
  },
  {
    id: 'nexys2',
    title: 'FPGA Nexys 2 Spartan-3E',
    uri: 'rf://hardware/nexys2',
    subtitle: 'Reloj 50 MHz · Divisores y Timing VHDL',
  },
];

export function CoWorkConsole() {
  const [mcpEnabled, setMcpEnabled] = useState<boolean>(true);
  const [providers, setProviders] = useState<ProviderStatus[]>([]);
  const [hardware, setHardware] = useState<Record<string, Record<string, unknown>>>({});
  const [auditTrace, setAuditTrace] = useState<AuditEntry[]>([]);

  const [selectedIds, setSelectedIds] = useState<ResourceKey[]>(['adf4360-1']);
  const [currentView, setCurrentView] = useState<string>('rf_bench_monitor');
  const [humanIntent, setHumanIntent] = useState<string>(
    'Sintonizar oscilador local ADF4360-1 en 2450.0 MHz con f_REF=10 MHz y espaciado PFD de 250 kHz.',
  );
  const [constraintsJson, setConstraintsJson] = useState<string>(
    JSON.stringify(
      {
        f_ref_mhz: 10.0,
        f_lo_target_mhz: 2450.0,
        pfd_spacing_khz: 250.0,
        prescaler_p: '16/17',
      },
      null,
      2,
    ),
  );

  const [operatorId, setOperatorId] = useState<string>('sergio.rago@citedef.gob.ar');
  const [operators, setOperators] = useState<ConnectedOperator[]>([]);
  const [locks, setLocks] = useState<ResourceLock[]>([]);
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [skillCompat, setSkillCompat] = useState<SkillCompatSummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [stagedHitl, setStagedHitl] = useState<HitlStageResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'error' | 'success' | 'info';
    text: string;
  } | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  const refreshAll = useCallback(async () => {
    try {
      const [statusRes, resourcesRes, locksRes, compatRes] = await Promise.all([
        fetch('/api/mcp/status'),
        fetch('/api/mcp/resources'),
        fetch('/api/cowork/locks'),
        fetch('/api/skills/compatibility'),
      ]);
      if (statusRes.ok) {
        const sData = (await statusRes.json()) as {
          mcp_enabled: boolean;
          providers: ProviderStatus[];
        };
        setMcpEnabled(sData.mcp_enabled);
        setProviders(sData.providers || []);
      }
      if (resourcesRes.ok) {
        const rData = (await resourcesRes.json()) as {
          mcp_enabled: boolean;
          hardware: Record<string, Record<string, unknown>>;
          audit_trace: AuditEntry[];
        };
        setMcpEnabled(rData.mcp_enabled);
        setHardware(rData.hardware || {});
        setAuditTrace(rData.audit_trace || []);
      }
      if (locksRes.ok) {
        const lData = (await locksRes.json()) as {
          locks: ResourceLock[];
          operators: ConnectedOperator[];
        };
        setLocks(lData.locks || []);
        setOperators(lData.operators || []);
      }
      if (compatRes.ok) {
        const cData = (await compatRes.json()) as SkillCompatSummary;
        setSkillCompat(cData);
      }
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'No se pudo contactar el backend Express/FastMCP en el puerto 3000.',
      });
    }
  }, []);

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  useEffect(() => {
    let closedByEffect = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connectWs = () => {
      if (closedByEffect) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(
        `${protocol}//${window.location.host}/ws/cowork?operator_id=${encodeURIComponent(
          operatorId.trim() || 'sergio.rago@citedef.gob.ar',
        )}`,
      );
      wsRef.current = socket;

      socket.onopen = () => {
        if (!closedByEffect) setWsConnected(true);
      };

      socket.onmessage = (ev) => {
        if (closedByEffect) return;
        try {
          const msg = JSON.parse(String(ev.data)) as {
            event: string;
            payload: Record<string, unknown>;
          };
          if (msg.event === 'session:init') {
            if (Array.isArray(msg.payload.operators)) {
              setOperators(msg.payload.operators as ConnectedOperator[]);
            }
            if (Array.isArray(msg.payload.locks)) {
              setLocks(msg.payload.locks as ResourceLock[]);
            }
            if (msg.payload.hardware && typeof msg.payload.hardware === 'object') {
              setHardware(msg.payload.hardware as Record<string, Record<string, unknown>>);
            }
          } else if (msg.event === 'presence:update') {
            if (Array.isArray(msg.payload.operators)) {
              setOperators(msg.payload.operators as ConnectedOperator[]);
            }
          } else if (msg.event === 'lock:update') {
            if (Array.isArray(msg.payload.locks)) {
              setLocks(msg.payload.locks as ResourceLock[]);
            }
          } else if (msg.event === 'hardware:updated') {
            if (msg.payload.hardware && typeof msg.payload.hardware === 'object') {
              setHardware(msg.payload.hardware as Record<string, Record<string, unknown>>);
            }
          } else if (msg.event === 'hitl:staged') {
            const prop = msg.payload.proposal as HitlStageResponse | undefined;
            if (prop?.checkpoint_id) {
              setStagedHitl((curr) =>
                curr?.checkpoint_id === prop.checkpoint_id ? curr : prop,
              );
              void refreshAll();
            }
          } else if (msg.event === 'hitl:resolved') {
            const pid = String(msg.payload.proposal_id || '');
            setStagedHitl((curr) => (curr && curr.checkpoint_id === pid ? null : curr));
            if (msg.payload.hardware && typeof msg.payload.hardware === 'object') {
              setHardware(msg.payload.hardware as Record<string, Record<string, unknown>>);
            }
            void refreshAll();
          } else if (msg.event === 'killswitch:triggered') {
            setStagedHitl(null);
            setIsLoading(false);
            void refreshAll();
          }
        } catch {
          // Ignore malformed WS frame
        }
      };

      socket.onclose = () => {
        if (closedByEffect) return;
        setWsConnected(false);
        reconnectTimer = setTimeout(connectWs, 3000);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    connectWs();

    return () => {
      closedByEffect = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
    // Reconnect only on mount/unmount; operator name updates are pushed via operator:identify
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshAll]);

  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          event: 'operator:identify',
          operator_id: operatorId.trim() || 'sergio.rago@citedef.gob.ar',
        }),
      );
    }
  }, [operatorId]);

  const parsedConstraints = useMemo(() => {
    try {
      const parsed = JSON.parse(constraintsJson) as Record<string, unknown>;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }, [constraintsJson]);

  const contextualPayload = useMemo(
    () => ({
      selected_ids: selectedIds,
      current_view: currentView,
      human_intent: humanIntent,
      operator_id: operatorId.trim() || 'sergio.rago@citedef.gob.ar',
      constraints: parsedConstraints,
    }),
    [selectedIds, currentView, humanIntent, operatorId, parsedConstraints],
  );

  const handleToggleLock = async (resourceKey: ResourceKey) => {
    const cleanOp = operatorId.trim() || 'sergio.rago@citedef.gob.ar';
    const existing = locks.find((l) => l.resource_key === resourceKey);
    const endpoint =
      existing && existing.operator_id === cleanOp
        ? '/api/cowork/locks/release'
        : '/api/cowork/locks/acquire';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource_key: resourceKey, operator_id: cleanOp }),
      });
      const data = (await res.json()) as { error?: string; message?: string; locks?: ResourceLock[] };
      if (!res.ok) {
        setStatusMessage({
          kind: 'error',
          text: `HTTP ${res.status} (${data.error || 'LOCK_ERROR'}): ${data.message || 'No se pudo modificar el bloqueo.'}`,
        });
        return;
      }
      if (Array.isArray(data.locks)) setLocks(data.locks);
      setStatusMessage({
        kind: 'info',
        text:
          endpoint.endsWith('/acquire')
            ? `Recurso rf://hardware/${resourceKey} bloqueado en exclusiva por ${cleanOp} (TTL 5 min).`
            : `Bloqueo liberado sobre rf://hardware/${resourceKey} por ${cleanOp}.`,
      });
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'Error de red al gestionar bloqueo de recurso.',
      });
    }
  };

  const toggleResource = (id: ResourceKey) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const applyPreset = (preset: 'pll2450' | 'iqcal' | 'vhdl500' | 'unsafePfd') => {
    setStatusMessage(null);
    setStagedHitl(null);
    if (preset === 'pll2450') {
      setSelectedIds(['adf4360-1']);
      setCurrentView('spi_synthesizer');
      setHumanIntent(
        'Calcular latches SPI de 24 bits y sintonizar ADF4360-1 a 2450.0 MHz con PFD 250 kHz.',
      );
      setConstraintsJson(
        JSON.stringify(
          { f_ref_mhz: 10.0, f_lo_target_mhz: 2450.0, pfd_spacing_khz: 250.0, prescaler_p: '16/17' },
          null,
          2,
        ),
      );
    } else if (preset === 'iqcal') {
      setSelectedIds(['ad9761', 'ad8349']);
      setCurrentView('iq_constellation');
      setHumanIntent(
        'Fuga LO medida en -22.5 dBc y EVM 14.8% en 16-QAM: compensar offset DC I=-14 LSB, Q=+9 LSB manteniendo LO en -12 dBm.',
      );
      setConstraintsJson(
        JSON.stringify({ dc_offset_i_lsb: -14, dc_offset_q_lsb: 9, lo_drive_dbm: -12.0 }, null, 2),
      );
    } else if (preset === 'vhdl500') {
      setSelectedIds(['nexys2']);
      setCurrentView('fpga_timing');
      setHumanIntent(
        'Reconfigurar divisor VHDL en Nexys 2 (50 MHz) para 500 ksps con sobremuestreo OSR=10 y flanco ascendente IQWR.',
      );
      setConstraintsJson(
        JSON.stringify({ target_baud_ksps: 500.0, oversampling_ratio: 10 }, null, 2),
      );
    } else {
      setSelectedIds(['adf4360-1']);
      setCurrentView('spi_synthesizer');
      setHumanIntent(
        'Forzar frecuencia de detector de fase f_PFD = 10.0 MHz (> 8 MHz máximo) en 2450.0 MHz.',
      );
      setConstraintsJson(
        JSON.stringify(
          { f_ref_mhz: 10.0, f_lo_target_mhz: 2450.0, f_pfd_mhz: 10.0, prescaler_p: '16/17' },
          null,
          2,
        ),
      );
    }
  };

  const handleToggleMcp = async () => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/mcp/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: !mcpEnabled }),
      });
      const data = (await res.json()) as { mcp_enabled: boolean; message: string };
      setMcpEnabled(data.mcp_enabled);
      setStatusMessage({
        kind: data.mcp_enabled ? 'success' : 'error',
        text: data.message,
      });
      await refreshAll();
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetHardware = async () => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/mcp/reset', { method: 'POST' });
      const data = (await res.json()) as { error?: string; message?: string };
      if (!res.ok) {
        setStatusMessage({
          kind: 'error',
          text: `${data.error || 'ERROR'}: ${data.message || 'No se pudo reiniciar.'}`,
        });
        return;
      }
      setStagedHitl(null);
      setStatusMessage({
        kind: 'info',
        text: 'Banco de hardware restaurado a línea base nominal (ADF4360-1 = 2400.0 MHz).',
      });
      await refreshAll();
    } finally {
      setIsLoading(false);
    }
  };

  const handleKillSwitch = async () => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
    setStagedHitl(null);
    setIsLoading(false);
    try {
      const res = await fetch('/api/cowork/kill-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operator_id: operatorId.trim() || 'sergio.rago@citedef.gob.ar',
          reason: 'Kill-Switch manual activado desde la consola Co-Work (sin mutar hardware).',
        }),
      });
      const data = (await res.json()) as { cleared_checkpoints?: number };
      setStatusMessage({
        kind: 'error',
        text: `KILL-SWITCH ACTIVADO: corrida abortada al instante (${data.cleared_checkpoints ?? 0} checkpoint(s) limpiado(s), 0 mutaciones en hardware) y registrada en audit_trace.jsonl.`,
      });
      await refreshAll();
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'KILL-SWITCH ACTIVADO: petición en vuelo cancelada localmente sin mutar hardware.',
      });
    }
  };

  const handleDispatchIntent = async () => {
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
    }
    const controller = new AbortController();
    activeAbortRef.current = controller;
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/cowork/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contextualPayload),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!res.ok) {
        setStagedHitl(null);
        setStatusMessage({
          kind: 'error',
          text: `HTTP ${res.status} (${data.error || 'BLOQUEADO'}): ${data.message}`,
        });
        await refreshAll();
        return;
      }
      setStagedHitl(data as HitlStageResponse);
      setStatusMessage({
        kind: 'info',
        text: `Freno HITL interrupt() activo (${data.checkpoint_id}). El hardware NO fue mutado todavía; revisá el Diff exacto antes de confirmar.`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setStatusMessage({
        kind: 'error',
        text: 'Error de red al invocar /api/cowork/intent.',
      });
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      setIsLoading(false);
    }
  };

  const handleResolveHitl = async (decision: 'APPROVE' | 'REJECT') => {
    if (!stagedHitl) return;
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/cowork/hitl/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkpoint_id: stagedHitl.checkpoint_id,
          decision,
          operator_id: operatorId.trim() || 'sergio.rago@citedef.gob.ar',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMessage({
          kind: 'error',
          text: `HTTP ${res.status} (${data.error}): ${data.message}`,
        });
        return;
      }
      setStagedHitl(null);
      setStatusMessage({
        kind: decision === 'APPROVE' ? 'success' : 'info',
        text:
          decision === 'APPROVE'
            ? `Aprobado por ${operatorId}. Recurso ${data.resource_uri} actualizado y auditado en audit_trace.jsonl (hash ${String(data.audit_entry?.state_hash || '').slice(0, 12)}...).`
            : `Operación rechazada por ${operatorId}. El estado del hardware permaneció sin cambios.`,
      });
      await refreshAll();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section
      id="cowork-console"
      className="bg-white border border-slate-200 rounded-md p-6 md:p-8 space-y-6 print-flat"
    >
      {/* Encabezado y Switch Prueba 1 (Eliminatoria) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="space-y-1">
          <div className="text-xs font-mono uppercase tracking-wider text-blue-700">
            Prototipo Vivo · Cero Botones Ciegos ("Zero Blind Buttons")
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            Consola Co-Work Real · FastMCP + Skills Progresivas + Freno HITL
          </h2>
          <p className="text-sm text-slate-600 max-w-3xl">
            Ningún botón escribe directo al hardware. Seleccioná módulos, enviá tu intención contextual y verificá en vivo qué sucede al apagar el servidor MCP (Prueba 1) o al interceptar mutaciones en el freno HITL (Prueba 3).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMcp}
            disabled={isLoading}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
              mcpEnabled
                ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100'
                : 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100'
            }`}
          >
            <Power className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{mcpEnabled ? 'MCP_ENABLED = true (Apagar para Prueba 1)' : 'MCP_ENABLED = false (Reactivar MCP)'}</span>
          </button>

          <button
            type="button"
            onClick={handleKillSwitch}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
              isLoading || stagedHitl
                ? 'bg-rose-700 text-white border-rose-800 hover:bg-rose-800'
                : 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
            }`}
          >
            <OctagonX className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kill-Switch (Abortar Corrida)</span>
          </button>

          <button
            type="button"
            onClick={handleResetHardware}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restaurar Banco Base</span>
          </button>
        </div>
      </div>

      {!mcpEnabled && (
        <div
          role="alert"
          className="border border-rose-300 bg-rose-50 rounded-md p-4 flex items-start gap-3 text-sm text-rose-900"
        >
          <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-semibold">
              Prueba 1 (Eliminatoria) Activa — Servidor FastMCP Apagado (MCP_ENABLED=false)
            </div>
            <p className="text-xs text-rose-800 mt-0.5">
              Probá enviar cualquier intención, confirmar HITL o restaurar el banco: todas las operaciones mutadoras devolverán HTTP 503 MCP_SERVER_OFFLINE sin alterar el hardware.
            </p>
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className={`rounded-md border p-3.5 text-xs flex items-start gap-2.5 ${
            statusMessage.kind === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : statusMessage.kind === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}
        >
          {statusMessage.kind === 'error' ? (
            <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : statusMessage.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span className="leading-relaxed font-medium">{statusMessage.text}</span>
        </div>
      )}

      {/* Barra de Sesión Colaborativa Multi-Operador (WebSocket /ws/cowork) & Compatibilidad SemVer */}
      <div className="border border-slate-200 bg-slate-50/70 rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Users className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
            <span>Sesión Colaborativa ({wsConnected ? 'WS activo' : 'reconectando'})</span>
          </span>
          <span className="font-mono text-slate-600">
            {operators.length > 0
              ? `${operators.length} operador(es): ${Array.from(
                  new Set(operators.map((o) => o.operator_id)),
                ).join(', ')}`
              : operatorId}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-slate-600">
          {skillCompat && (
            <span className={skillCompat.all_compatible ? 'text-emerald-700 font-semibold' : 'text-rose-700 font-semibold'}>
              SemVer Orq v{skillCompat.orchestrator_version} ({skillCompat.required_range}) ·{' '}
              {skillCompat.skills.length} Skills {skillCompat.all_compatible ? 'compatibles' : 'incompatibles'}
            </span>
          )}
          <label htmlFor="collab-operator-id" className="sr-only">
            Operador activo
          </label>
          <input
            id="collab-operator-id"
            type="text"
            value={operatorId}
            onChange={(e) => setOperatorId(e.target.value)}
            className="px-2 py-1 text-[11px] font-mono bg-white border border-slate-300 rounded text-slate-900 w-52"
            placeholder="operador@citedef.gob.ar"
          />
        </div>
      </div>

      {/* PASO 1: Recursos Vivos MCP (Selección Contextual + Bloqueo Exclusivo Multi-Operador) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>1. Recursos MCP Vivos (rf://hardware/*) — Selección y Bloqueo Exclusivo</span>
          </h3>
          <span className="text-xs font-mono text-slate-500">
            selected_ids = [{selectedIds.join(', ')}]
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {RESOURCE_META.map((item) => {
            const isSelected = selectedIds.includes(item.id);
            const hw = hardware[item.id] || {};
            const activeLock = locks.find((l) => l.resource_key === item.id);
            const lockedByMe =
              activeLock &&
              activeLock.operator_id === (operatorId.trim() || 'sergio.rago@citedef.gob.ar');
            return (
              <div
                key={item.id}
                className={`border rounded-md p-3.5 transition-colors flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-slate-50/40 hover:bg-slate-50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleResource(item.id)}
                  className="text-left cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-blue-700">{item.id}</span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {isSelected ? 'SELECCIONADO' : 'Opcional'}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{item.title}</div>
                  <div className="text-[11px] font-mono text-slate-500 truncate">{item.uri}</div>

                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 text-xs font-mono text-slate-700 space-y-0.5 tabular-nums">
                    {item.id === 'adf4360-1' && (
                      <>
                        <div>f_LO: {String(hw.f_lo_mhz ?? '2400.0')} MHz</div>
                        <div>N_Latch: {String(hw.n_latch_hex ?? '0x025802')}</div>
                        <div>A/B: {String(hw.a_counter ?? 0)} / {String(hw.b_counter ?? 600)}</div>
                      </>
                    )}
                    {item.id === 'ad9761' && (
                      <>
                        <div>Offset I: {String(hw.dc_offset_i_lsb ?? 0)} LSB</div>
                        <div>Offset Q: {String(hw.dc_offset_q_lsb ?? 0)} LSB</div>
                        <div>IQWR: {String(hw.iqwr_polarity ?? 'RISING_EDGE')}</div>
                      </>
                    )}
                    {item.id === 'ad8349' && (
                      <>
                        <div>LO Drive: {String(hw.lo_drive_dbm ?? -12)} dBm</div>
                        <div>Fuga LO: {String(hw.lo_leakage_dbc ?? -22.5)} dBc</div>
                        <div>EVM: {String(hw.evm_percent ?? 14.8)}%</div>
                      </>
                    )}
                    {item.id === 'nexys2' && (
                      <>
                        <div>Baud: {String(hw.baud_ksps ?? 250)} ksps</div>
                        <div>OSR: {String(hw.oversampling_ratio ?? 10)}x</div>
                        <div>Margin: {String(hw.timing_margin_ns ?? 22)} ns</div>
                      </>
                    )}
                  </div>
                </button>

                <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono text-slate-500 truncate">
                    {activeLock
                      ? `Bloq: ${activeLock.operator_id.split('@')[0]}`
                      : 'Libre'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleLock(item.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono font-semibold rounded border cursor-pointer shrink-0 ${
                      lockedByMe
                        ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                        : activeLock
                          ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {lockedByMe ? (
                      <>
                        <Unlock className="w-3 h-3" aria-hidden="true" />
                        <span>Liberar</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>{activeLock ? 'Ocupado' : 'Bloquear'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PASO 2: Intención del Operador y Payload Contextual */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 border-t border-slate-200 pt-5">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="human-intent-input" className="text-sm font-semibold text-slate-900">
              2. Intención del Operador y Escenarios de Prueba
            </label>
            <select
              aria-label="Vista actual"
              value={currentView}
              onChange={(e) => setCurrentView(e.target.value)}
              className="text-xs font-mono border border-slate-300 rounded px-2 py-1 bg-white text-slate-700"
            >
              <option value="rf_bench_monitor">vista: rf_bench_monitor</option>
              <option value="spi_synthesizer">vista: spi_synthesizer</option>
              <option value="iq_constellation">vista: iq_constellation</option>
              <option value="fpga_timing">vista: fpga_timing</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset('pll2450')}
              className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
            >
              Cargar Caso SPI 2450 MHz
            </button>
            <button
              type="button"
              onClick={() => applyPreset('iqcal')}
              className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
            >
              Cargar Caso Calibración I/Q
            </button>
            <button
              type="button"
              onClick={() => applyPreset('vhdl500')}
              className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
            >
              Cargar Caso VHDL 500 ksps
            </button>
            <button
              type="button"
              onClick={() => applyPreset('unsafePfd')}
              className="px-2.5 py-1 text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded cursor-pointer"
            >
              Probar Violación f_PFD &gt; 8 MHz
            </button>
          </div>

          <textarea
            id="human-intent-input"
            rows={3}
            value={humanIntent}
            onChange={(e) => setHumanIntent(e.target.value)}
            className="w-full px-3 py-2 text-sm text-slate-900 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
          />

          <div className="space-y-1">
            <label htmlFor="constraints-input" className="text-xs font-mono text-slate-600">
              Restricciones estructuradas (JSON constraints):
            </label>
            <textarea
              id="constraints-input"
              rows={4}
              value={constraintsJson}
              onChange={(e) => setConstraintsJson(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono text-slate-800 bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <button
            type="button"
            onClick={handleDispatchIntent}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isLoading ? 'Ejecutando Router + FastMCP...' : 'Enviar Payload Contextual al Agente'}
            </span>
          </button>
        </div>

        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Payload Real Enviado (POST /api/cowork/intent)</span>
          </div>
          <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono overflow-x-auto leading-relaxed max-h-64">
            {JSON.stringify(contextualPayload, null, 2)}
          </pre>

          <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">
              Cadena Multi-Proveedor Unificada (.env)
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
              {providers.map((p, idx) => (
                <div key={p.name} className="bg-white border border-slate-200 rounded px-2 py-1">
                  <span className="font-semibold text-slate-900">
                    {idx + 1}. {p.name}
                  </span>
                  <div className="text-slate-500 truncate">{p.router_model}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* PASO 3: Freno HITL (interrupt) + Skill Progresiva Cargada */}
      {stagedHitl && (
        <div className="border-2 border-amber-400 bg-amber-50/40 rounded-md p-5 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-200 pb-4">
            <div className="space-y-1">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>
                  FRENO HITL ACTIVO · status = {stagedHitl.status} · Recurso SIN Mutar
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Revisión Obligatoria Previa a Escritura en {stagedHitl.resource_uri}
              </h3>
              <p className="text-xs text-slate-700 font-mono">
                Skill cargada: <strong>{stagedHitl.skill_loaded} v{stagedHitl.skill_version || '2.0.0'}</strong> (Orq v{stagedHitl.orchestrator_version || '2.1.0'} · {stagedHitl.token_comparison.progressive_skill_tokens} tok vs {stagedHitl.token_comparison.monolithic_prompt_tokens} monolítico · ahorro {stagedHitl.token_comparison.savings_pct}%) · Tool: <strong>{stagedHitl.mcp_tool}</strong>
              </p>
            </div>

            <div className="text-right text-xs font-mono text-slate-600">
              <div>checkpoint_id: {stagedHitl.checkpoint_id}</div>
              <div>provider: {stagedHitl.provider_used}</div>
              <div>
                ahorro: {stagedHitl.token_comparison.tokens_saved ?? 4400} tok (~$
                {(stagedHitl.token_comparison.estimated_usd_saved_per_turn ?? 0.0132).toFixed(4)} USD/turno · $0 Ollama)
              </div>
            </div>
          </div>

          {/* Aviso de selección multi-dominio (si aplica) */}
          {stagedHitl.multi_domain_warning && (
            <div className="bg-amber-100/70 border border-amber-300 rounded p-3 text-xs text-amber-950 font-medium">
              {stagedHitl.multi_domain_warning}
            </div>
          )}

          {/* Plan de Acción + Traza Cruda ReAct + Resiliencia Multi-Proveedor */}
          <div className="bg-white border border-slate-200 rounded p-3.5 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Plan Validado por la Skill &amp; FastMCP (RecursionLimit={stagedHitl.recursion_limit ?? 3} · Timeout=30s)
            </div>
            <ul className="text-xs text-slate-800 space-y-1 font-mono">
              {stagedHitl.plan.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
            {stagedHitl.react_trace && (
              <div className="pt-2 border-t border-slate-200 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                  Traza Cruda ReAct (Sección 3.2 · THOUGHT → ACTION → OBSERVATION → FINAL ANSWER)
                </div>
                <pre className="text-[11px] font-mono bg-slate-900 text-slate-100 rounded p-2.5 whitespace-pre-wrap leading-relaxed">
                  {stagedHitl.react_trace}
                </pre>
              </div>
            )}
            {stagedHitl.fallback_attempts && stagedHitl.fallback_attempts.length > 0 && (
              <div className="pt-2 border-t border-slate-200 text-[11px] font-mono text-slate-600">
                <span className="font-semibold text-slate-800">Rotación Multi-Proveedor (.env): </span>
                {stagedHitl.fallback_attempts
                  .map((a, i) => `${i + 1}. ${a.provider} (${a.status})`)
                  .join(' -> ')}
              </div>
            )}
          </div>

          {/* Tabla Diff Exacto + JSON Patch + SKILL.md Cargada */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-3">
              <div className="bg-white border border-slate-200 rounded overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-100 border-b border-slate-200 text-xs font-semibold text-slate-800">
                  Diff Exacto de Mutación Propuesta (Antes vs. Después)
                </div>
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 px-3">Campo</th>
                      <th className="py-2 px-3">Valor Actual (Vivo)</th>
                      <th className="py-2 px-3">Valor Propuesto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {stagedHitl.diff_rows.map((row) => (
                      <tr key={row.campo}>
                        <td className="py-2 px-3 font-semibold text-slate-900">{row.campo}</td>
                        <td className="py-2 px-3 text-rose-700 bg-rose-50/40">{row.valor_actual}</td>
                        <td className="py-2 px-3 text-emerald-800 bg-emerald-50/40 font-semibold">
                          {row.valor_propuesto}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="bg-slate-900 text-slate-100 rounded p-3 text-xs font-mono overflow-x-auto">
                <div className="text-slate-400 mb-1">JSON Patch RFC 6902:</div>
                <pre>{JSON.stringify(stagedHitl.json_patch, null, 2)}</pre>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                <span>SKILL.md Cargada Bajo Demanda (skills/{stagedHitl.skill_loaded}/SKILL.md)</span>
              </div>
              <pre className="text-[11px] font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded p-2.5 max-h-60 overflow-y-auto whitespace-pre-wrap">
                {stagedHitl.skill_markdown}
              </pre>
            </div>
          </div>

          {/* Firma y Botones de Aprobación Explícita HITL */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-amber-200 pt-4">
            <div className="flex items-center gap-2">
              <label htmlFor="hitl-operator" className="text-xs font-medium text-slate-700">
                Responsable HITL:
              </label>
              <input
                id="hitl-operator"
                type="text"
                value={operatorId}
                onChange={(e) => setOperatorId(e.target.value)}
                className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded text-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleResolveHitl('REJECT')}
                disabled={isLoading}
                className="px-4 py-2 text-xs font-semibold text-rose-800 bg-white border border-rose-300 hover:bg-rose-50 rounded-md cursor-pointer"
              >
                Rechazar (Abortar sin Mutar)
              </button>
              <button
                type="button"
                onClick={() => handleResolveHitl('APPROVE')}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Aprobar y Ejecutar MCP Tool</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PASO 4: Log Append-Only en Vivo (audit_trace.jsonl) */}
      <div className="border-t border-slate-200 pt-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-blue-700" aria-hidden="true" />
            <span>4. Trazabilidad Verificable Punta a Punta (audit_trace.jsonl en disco)</span>
          </h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            {auditTrace.length} registros auditados
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-2 px-3">Timestamp / ID</th>
                <th className="py-2 px-3">Selección → Skill</th>
                <th className="py-2 px-3">MCP Tool / Proveedor</th>
                <th className="py-2 px-3">HITL / Estado</th>
                <th className="py-2 px-3">SHA-256 Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono">
              {auditTrace.slice(0, 10).map((entry, idx) => (
                <tr key={`${entry.checkpoint_id}-${entry.stage || entry.status}-${entry.timestamp_utc}-${idx}`} className="bg-white">
                  <td className="py-2 px-3 text-slate-600">
                    <div>{entry.proposal_id || entry.checkpoint_id}</div>
                    <div className="text-[10px] text-slate-400">
                      {entry.timestamp_utc.replace('T', ' ').slice(0, 19)}Z
                    </div>
                  </td>
                  <td className="py-2 px-3 text-slate-800">
                    <div>[{(entry.selected_ids || []).join(', ')}]</div>
                    <div className="text-blue-700">{entry.skill_loaded || '—'}</div>
                  </td>
                  <td className="py-2 px-3 text-slate-700">
                    <div>{entry.mcp_tool || '—'}</div>
                    <div className="text-[11px] text-slate-500">{entry.provider_used || '—'}</div>
                  </td>
                  <td className="py-2 px-3">
                    <span
                      className={`font-semibold ${
                        entry.status === 'COMMITTED'
                          ? 'text-emerald-700'
                          : entry.status === 'BLOCKED_BY_GUARD'
                            ? 'text-rose-700'
                            : entry.status === 'AWAITING_HUMAN_APPROVAL'
                              ? 'text-blue-700'
                              : 'text-amber-700'
                      }`}
                    >
                      {entry.stage || entry.hitl_decision} · {entry.status}
                    </span>
                    <div className="text-[10px] text-slate-500">
                      {entry.reviewed_by || entry.operator_id || '—'}
                    </div>
                  </td>
                  <td className="py-2 px-3 text-slate-500">
                    {entry.state_hash ? `${entry.state_hash.slice(0, 14)}…` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
