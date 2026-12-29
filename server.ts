import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';

type ResourceKey = 'adf4360-1' | 'ad9761' | 'ad8349' | 'nexys2';

interface CoWorkIntentRequest {
  selected_ids: string[];
  current_view: string;
  human_intent: string;
  constraints?: Record<string, unknown>;
  operator_id?: string;
}

interface ResourceLock {
  resource_key: ResourceKey;
  operator_id: string;
  acquired_at: string;
  expires_at: string;
}

interface ConnectedOperator {
  client_id: string;
  operator_id: string;
  connected_at: string;
}

interface HitlResolveRequest {
  checkpoint_id?: string;
  proposal_id?: string;
  decision?: 'APPROVE' | 'REJECT';
  approved?: boolean;
  operator_id?: string;
  reviewed_by?: string;
}

interface JsonPatchOp {
  op: 'replace' | 'add' | 'remove';
  path: string;
  value: unknown;
}

interface DiffRow {
  campo: string;
  valor_actual: string;
  valor_propuesto: string;
}

interface PendingCheckpoint {
  checkpoint_id: string;
  resource_key: ResourceKey;
  resource_uri: string;
  selected_ids: string[];
  current_view: string;
  human_intent: string;
  skill_id: string;
  mcp_tool: string;
  provider_used: string;
  fallback_attempts: Array<{ provider: string; status: string; model?: string }>;
  plan: string[];
  current_value: Record<string, unknown>;
  proposed_value: Record<string, unknown>;
  diff_rows: DiffRow[];
  json_patch: JsonPatchOp[];
  created_at: string;
}

const ROOT_DIR = process.cwd();
const PORT = Number(process.env.PORT || 3000);
const AUDIT_TRACE_PATH = path.resolve(
  ROOT_DIR,
  process.env.AUDIT_TRACE_PATH || 'audit_trace.jsonl',
);

const BASELINE_HARDWARE_STATE: Record<ResourceKey, Record<string, unknown>> = {
  'adf4360-1': {
    component: 'ADF4360-1 PLL/VCO',
    f_ref_mhz: 10.0,
    f_lo_mhz: 2400.0,
    f_pfd_khz: 250.0,
    prescaler_p: '16/17',
    r_counter: 40,
    b_counter: 600,
    a_counter: 0,
    r_latch_hex: '0x3000A1',
    control_latch_hex: '0x4FE100',
    n_latch_hex: '0x025802',
    lock_detect: true,
  },
  ad9761: {
    component: 'AD9761 Dual 10-bit DAC',
    iq_bus_bits: 10,
    dc_offset_i_lsb: 0,
    dc_offset_q_lsb: 0,
    iqwr_polarity: 'RISING_EDGE',
    iqreset_active: false,
  },
  ad8349: {
    component: 'AD8349 Quadrature Modulator',
    lo_drive_dbm: -12.0,
    lo_leakage_dbc: -22.5,
    quadrature_phase_err_deg: 7.2,
    evm_percent: 14.8,
    modulation: '16-QAM',
  },
  nexys2: {
    component: 'Digilent Nexys 2 (Spartan-3E)',
    f_clk_mhz: 50.0,
    baud_ksps: 250.0,
    oversampling_ratio: 10,
    dac_update_mhz: 2.5,
    timing_margin_ns: 22.0,
  },
};

function cloneBaseline(): Record<ResourceKey, Record<string, unknown>> {
  return JSON.parse(JSON.stringify(BASELINE_HARDWARE_STATE)) as Record<
    ResourceKey,
    Record<string, unknown>
  >;
}

let mcpEnabled = (process.env.MCP_ENABLED || 'true').toLowerCase() === 'true';
const hitlRequired = (process.env.HITL_REQUIRED || 'true').toLowerCase() !== 'false';
let liveHardwareState: Record<ResourceKey, Record<string, unknown>> = cloneBaseline();
const pendingCheckpoints = new Map<string, PendingCheckpoint>();
const resourceLocks = new Map<ResourceKey, ResourceLock>();
const connectedOperators = new Map<WebSocket, ConnectedOperator>();
const LOCK_TTL_MS = 5 * 60 * 1000;
const ORCHESTRATOR_API_VERSION = '2.1.0';
const REQUIRED_SKILL_MAJOR = 2;
const COMPATIBLE_SKILL_RANGE = `^${REQUIRED_SKILL_MAJOR}.0.0`;

function isValidResourceKey(key: string): key is ResourceKey {
  return key === 'adf4360-1' || key === 'ad9761' || key === 'ad8349' || key === 'nexys2';
}

function getActiveLock(resourceKey: ResourceKey): ResourceLock | null {
  const lock = resourceLocks.get(resourceKey);
  if (!lock) return null;
  if (Date.parse(lock.expires_at) <= Date.now()) {
    resourceLocks.delete(resourceKey);
    return null;
  }
  return lock;
}

function listActiveLocks(): ResourceLock[] {
  const result: ResourceLock[] = [];
  for (const key of ['adf4360-1', 'ad9761', 'ad8349', 'nexys2'] as ResourceKey[]) {
    const lock = getActiveLock(key);
    if (lock) result.push(lock);
  }
  return result;
}

function parseSkillVersion(skillMarkdown: string): string | null {
  const frontmatterMatch = skillMarkdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!frontmatterMatch) return null;
  const verMatch = frontmatterMatch[1].match(/^version:\s*["']?([^"'\r\n]+)["']?/m);
  return verMatch ? verMatch[1].trim() : null;
}

function isSkillSemverCompatible(version: string | null): boolean {
  if (!version) return false;
  const m = version.match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return false;
  return Number(m[1]) === REQUIRED_SKILL_MAJOR;
}

function isTlsAllowed(baseUrl: string): { ok: boolean; reason?: string; isLoopback: boolean } {
  try {
    const parsed = new URL(baseUrl);
    const host = parsed.hostname.toLowerCase();
    const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    if (parsed.protocol === 'https:') {
      return { ok: true, isLoopback };
    }
    if (parsed.protocol === 'http:' && isLoopback) {
      return { ok: true, isLoopback: true };
    }
    if (process.env.ALLOW_INSECURE_REMOTE_HTTP === 'true' && parsed.protocol === 'http:') {
      return { ok: true, isLoopback: false };
    }
    return {
      ok: false,
      isLoopback: false,
      reason: `TLS obligatorio para endpoints externos (${parsed.protocol}//${host}).`,
    };
  } catch {
    return { ok: false, isLoopback: false, reason: 'URL de proveedor inválida.' };
  }
}

let wsBroadcast: (event: string, payload: unknown) => void = () => {};

function readFileSafe(relPath: string): string {
  const fullPath = path.resolve(ROOT_DIR, relPath);
  if (!fs.existsSync(fullPath)) return '';
  return fs.readFileSync(fullPath, 'utf-8');
}

function readAuditTrace(limit = 50): Array<Record<string, unknown>> {
  if (!fs.existsSync(AUDIT_TRACE_PATH)) return [];
  const raw = fs.readFileSync(AUDIT_TRACE_PATH, 'utf-8');
  const lines = raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const parsed: Array<Record<string, unknown>> = [];
  for (const line of lines) {
    try {
      parsed.push(JSON.parse(line) as Record<string, unknown>);
    } catch {
      // Skip malformed line without breaking audit UI
    }
  }
  return parsed.slice(-limit).reverse();
}

function appendAuditTrace(entry: Record<string, unknown>): void {
  fs.appendFileSync(AUDIT_TRACE_PATH, `${JSON.stringify(entry)}\n`, 'utf-8');
}

function sha256Hex(obj: unknown): string {
  const keys =
    obj && typeof obj === 'object' ? Object.keys(obj as Record<string, unknown>).sort() : undefined;
  return crypto.createHash('sha256').update(JSON.stringify(obj, keys)).digest('hex');
}

function getProviderChain() {
  const orderRaw =
    process.env.FALLBACK_CHAIN ||
    process.env.PROVIDER_FALLBACK_ORDER ||
    'ollama,groq,openrouter,huggingface';
  const primaryProvider = (process.env.LLM_PROVIDER || '').trim().toLowerCase();
  const parsedOrder = orderRaw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const order = primaryProvider
    ? [primaryProvider, ...parsedOrder.filter((p) => p !== primaryProvider)]
    : parsedOrder;

  const catalog: Record<
    string,
    {
      name: string;
      baseUrl: string;
      apiKey: string;
      routerModel: string;
      execModel: string;
      requiresRemoteKey: boolean;
    }
  > = {
    ollama: {
      name: 'ollama',
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
      apiKey: process.env.OLLAMA_API_KEY || 'ollama',
      routerModel: process.env.OLLAMA_ROUTER_MODEL || 'rf-copilot-qwen2.5-3b-router',
      execModel: process.env.OLLAMA_EXEC_MODEL || 'rf-copilot-qwen2.5-3b-exec',
      requiresRemoteKey: false,
    },
    groq: {
      name: 'groq',
      baseUrl: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1',
      apiKey: process.env.GROQ_API_KEY || '',
      routerModel: process.env.GROQ_ROUTER_MODEL || 'llama-3.1-8b-instant',
      execModel: process.env.GROQ_EXEC_MODEL || 'llama-3.3-70b-versatile',
      requiresRemoteKey: true,
    },
    openrouter: {
      name: 'openrouter',
      baseUrl: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1',
      apiKey: process.env.OPENROUTER_API_KEY || '',
      routerModel: process.env.OPENROUTER_EXEC_MODEL || 'qwen/qwen-2.5-72b-instruct',
      execModel: process.env.OPENROUTER_EXEC_MODEL || 'qwen/qwen-2.5-72b-instruct',
      requiresRemoteKey: true,
    },
    huggingface: {
      name: 'huggingface',
      baseUrl: process.env.HF_BASE_URL || 'https://router.huggingface.co/v1',
      apiKey: process.env.HF_TOKEN || '',
      routerModel: process.env.HF_EXEC_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
      execModel: process.env.HF_EXEC_MODEL || 'Qwen/Qwen2.5-7B-Instruct',
      requiresRemoteKey: true,
    },
  };

  return order.map((name) => catalog[name]).filter(Boolean);
}

const RECURSION_LIMIT = 3;
const EXECUTION_TIMEOUT_MS = Number(process.env.AGENT_EXECUTION_TIMEOUT_MS || 30_000);

function isKeyConfigured(apiKey: string): boolean {
  return Boolean(apiKey && !apiKey.startsWith('MY_'));
}

function buildReactTrace(params: {
  selectedIds: string[];
  skillId: string;
  mcpTool: string;
  resourceUri: string;
  providerUsed: string;
  humanIntent: string;
  observation: string;
  finalAnswer: string;
}): string {
  return [
    `THOUGHT: Operador selecciono [${params.selectedIds.join(', ')}] con intencion "${params.humanIntent}". Regla Co-Work prohibe calculo manual de registros RF -> cargar unicamente skills/${params.skillId}/SKILL.md y validar via ${params.providerUsed} (RecursionLimit=${RECURSION_LIMIT}, timeout=${EXECUTION_TIMEOUT_MS / 1000}s).`,
    `ACTION: read_mcp_resource("${params.resourceUri}") -> call_mcp_tool("${params.mcpTool}", args_sanitized)`,
    `OBSERVATION: ${params.observation}`,
    `FINAL ANSWER: ${params.finalAnswer}`,
  ].join('\n');
}

async function runMultiProviderClassification(params: {
  selectedIds: string[];
  skillId: string;
  humanIntent: string;
  constraints: Record<string, unknown>;
  bootstrapMarkdown: string;
  skillMarkdown: string;
  abortSignal?: AbortSignal;
}): Promise<{
  provider_used: string;
  llm_reasoning: string | null;
  attempts: Array<{ provider: string; status: string; model?: string }>;
  latency_ms: number;
}> {
  const { selectedIds, skillId, humanIntent, constraints, bootstrapMarkdown, skillMarkdown, abortSignal } =
    params;
  const startedAt = Date.now();
  const chain = getProviderChain();
  const attempts: Array<{ provider: string; status: string; model?: string }> = [];

  const systemPrompt = [
    bootstrapMarkdown.trim(),
    '---',
    `SKILL ACTIVA CARGADA BAJO DEMANDA (${skillId}):`,
    skillMarkdown.trim(),
    '---',
    'Responde exclusivamente JSON con la forma {"validated_skill":"<id>","summary":"<plan breve en 1 oración>","safety_notes":["..."]}.',
  ].join('\n');

  const userPayload = JSON.stringify({
    selected_ids: selectedIds,
    target_skill: skillId,
    human_intent: humanIntent,
    constraints,
  });

  for (const ep of chain) {
    if (abortSignal?.aborted) {
      throw new Error('KILL_SWITCH_ABORTED');
    }
    if (ep.requiresRemoteKey && !isKeyConfigured(ep.apiKey)) {
      attempts.push({ provider: ep.name, status: 'skipped_missing_key', model: ep.execModel });
      continue;
    }

    if (ep.name === 'ollama' && process.env.OLLAMA_AUTO_PROBE === 'false') {
      attempts.push({
        provider: ep.name,
        status: 'skipped_auto_probe_disabled',
        model: ep.routerModel,
      });
      continue;
    }

    const edgeSystemPrompt = [
      `Eres router RF-CoPilot (CITEDEF). Skill activa: ${skillId}.`,
      'Limites: f_PFD<=8MHz, LO<=-10dBm, HITL obligatorio.',
      `Responde solo JSON breve: {"validated_skill":"${skillId}","summary":"<1 oracion>"}`,
    ].join(' ');

    const tlsCheck = isTlsAllowed(ep.baseUrl);
    if (!tlsCheck.ok) {
      attempts.push({
        provider: ep.name,
        status: `blocked_insecure_transport (${tlsCheck.reason || 'TLS required'})`,
        model: ep.routerModel,
      });
      continue;
    }

    const endpointUrl = `${ep.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const timeoutMs =
      ep.name === 'ollama' ? Number(process.env.OLLAMA_TIMEOUT_MS || 28000) : 6000;
    const tryCall = async (modelName: string, useJsonFormat: boolean) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const onExternalAbort = () => controller.abort();
      abortSignal?.addEventListener('abort', onExternalAbort, { once: true });
      try {
        const bodyPayload: Record<string, unknown> = {
          model: modelName,
          temperature: 0.1,
          max_tokens: ep.name === 'ollama' ? 60 : 140,
          messages: [
            { role: 'system', content: ep.name === 'ollama' ? edgeSystemPrompt : systemPrompt },
            { role: 'user', content: userPayload },
          ],
        };
        if (useJsonFormat) {
          bodyPayload.response_format = { type: 'json_object' };
        }
        return await fetch(endpointUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${ep.apiKey}`,
          },
          body: JSON.stringify(bodyPayload),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeoutId);
        abortSignal?.removeEventListener('abort', onExternalAbort);
      }
    };

    try {
      let activeModel = ep.routerModel;
      let response = await tryCall(activeModel, true);
      if (response.status === 400) {
        // Fallback automático sin response_format para modelos HF/Ollama que no soportan json_object
        response = await tryCall(activeModel, false);
      }
      if (response.status === 404 && ep.name === 'ollama') {
        let discoveredModel = 'qwen2.5:3b';
        try {
          const ollamaRoot = ep.baseUrl.replace(/\/v1\/?$/, '');
          const tagsRes = await fetch(`${ollamaRoot}/api/tags`, {
            signal: AbortSignal.timeout(1200),
          });
          if (tagsRes.ok) {
            const tagsJson = (await tagsRes.json()) as {
              models?: Array<{ name?: string }>;
            };
            const names = (tagsJson.models || [])
              .map((m) => m.name)
              .filter((n): n is string => Boolean(n));
            const preferred =
              names.find((n) => n.includes('rf-copilot')) ||
              names.find((n) => n.includes('qwen2.5')) ||
              names[0];
            if (preferred) discoveredModel = preferred;
          }
        } catch {
          // Mantener qwen2.5:3b si /api/tags no responde
        }
        if (discoveredModel !== activeModel) {
          activeModel = discoveredModel;
          response = await tryCall(activeModel, true);
          if (response.status === 400) {
            response = await tryCall(activeModel, false);
          }
        }
      }

      if (response.ok) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const rawContent = data.choices?.[0]?.message?.content || '';
        let reasoning: string | null = null;
        try {
          const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
          const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawContent) as {
            summary?: string;
          };
          reasoning = parsed.summary || rawContent.slice(0, 180) || null;
        } catch {
          reasoning = rawContent.trim().slice(0, 180) || null;
        }
        attempts.push({ provider: ep.name, status: 'ok_http_200', model: activeModel });
        return {
          provider_used: `${ep.name}/${activeModel}`,
          llm_reasoning: reasoning,
          attempts,
          latency_ms: Date.now() - startedAt,
        };
      }
      attempts.push({
        provider: ep.name,
        status: `fallback_http_${response.status}`,
        model: activeModel,
      });
    } catch (err) {
      if (abortSignal?.aborted) {
        throw new Error('KILL_SWITCH_ABORTED');
      }
      const label = err instanceof Error ? err.name : 'network_error';
      attempts.push({
        provider: ep.name,
        status:
          ep.name === 'ollama'
            ? label === 'AbortError'
              ? `fallback_timeout_cpu (${timeoutMs} ms)`
              : 'offline_fallback_next (daemon Ollama local no activo en :11434)'
            : `fallback_${label}`,
        model: ep.routerModel,
      });
    }
  }

  return {
    provider_used: 'deterministic-physics-planner/citedef-slm-guard',
    llm_reasoning: null,
    attempts,
    latency_ms: Date.now() - startedAt,
  };
}

type SkillId = 'spi-pll-config' | 'iq-constellation-diag' | 'vhdl-timing-verify';

function selectProgressiveSkill(
  selectedIds: string[],
  currentView: string,
  humanIntent: string,
): {
  skillId: SkillId;
  candidateSkills: SkillId[];
  multiDomainWarning: string | null;
} {
  const joinedIds = selectedIds.join(',').toLowerCase();
  const text = `${currentView} ${humanIntent}`.toLowerCase();
  const candidates = new Set<SkillId>();

  if (joinedIds.includes('adf4360')) candidates.add('spi-pll-config');
  if (joinedIds.includes('ad9761') || joinedIds.includes('ad8349')) {
    candidates.add('iq-constellation-diag');
  }
  if (joinedIds.includes('nexys2')) candidates.add('vhdl-timing-verify');

  let intentSkill: SkillId | null = null;
  if (/(adf4360|pll|spi|latch|f_lo|f_pfd|muxout|24\d{2}|mhz\s+lo)/i.test(text)) {
    intentSkill = 'spi-pll-config';
    candidates.add('spi-pll-config');
  } else if (
    /(ad9761|ad8349|evm|fuga|portadora|constel|16-qam|qpsk|offset|cuadratura|dbm|\biq\b)/i.test(
      text,
    )
  ) {
    intentSkill = 'iq-constellation-diag';
    candidates.add('iq-constellation-diag');
  } else if (/(nexys2|vhdl|spartan|baud|ksps|osr|clock|timing|iqwr|iqreset)/i.test(text)) {
    intentSkill = 'vhdl-timing-verify';
    candidates.add('vhdl-timing-verify');
  }

  let skillId: SkillId = 'vhdl-timing-verify';
  if (intentSkill && candidates.has(intentSkill)) {
    skillId = intentSkill;
  } else if (candidates.has('spi-pll-config')) {
    skillId = 'spi-pll-config';
  } else if (candidates.has('iq-constellation-diag')) {
    skillId = 'iq-constellation-diag';
  }

  const candidateSkills = Array.from(candidates);
  const multiDomainWarning =
    candidateSkills.length > 1
      ? `Selección multi-dominio detectada [${candidateSkills.join(', ')}]: se priorizó '${skillId}' por contexto e intención; los demás módulos quedan en lectura de contexto sin mutar.`
      : null;

  return { skillId, candidateSkills, multiDomainWarning };
}

function buildMinimalJsonPatchAndDiff(
  currentObj: Record<string, unknown>,
  proposedObj: Record<string, unknown>,
  units: Record<string, string> = {},
): { json_patch: JsonPatchOp[]; diff_rows: DiffRow[] } {
  const json_patch: JsonPatchOp[] = [];
  const diff_rows: DiffRow[] = [];
  for (const key of Object.keys(proposedObj)) {
    const beforeVal = currentObj[key];
    const afterVal = proposedObj[key];
    if (JSON.stringify(beforeVal) !== JSON.stringify(afterVal)) {
      json_patch.push({ op: 'replace', path: `/${key}`, value: afterVal });
      const unit = units[key] ? ` ${units[key]}` : '';
      diff_rows.push({
        campo: key,
        valor_actual: `${String(beforeVal)}${unit}`,
        valor_propuesto: `${String(afterVal)}${unit}`,
      });
    }
  }
  return { json_patch, diff_rows };
}

function applyJsonPatch(
  baseObj: Record<string, unknown>,
  patchOps: JsonPatchOp[],
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...baseObj };
  for (const op of patchOps) {
    const key = op.path.replace(/^\//, '');
    if (!key) continue;
    if (op.op === 'replace' || op.op === 'add') {
      next[key] = op.value;
    } else if (op.op === 'remove') {
      delete next[key];
    }
  }
  return next;
}

function collectWebPrototypeSources(): Record<string, string> {
  const files: Record<string, string> = {
    'AGENT_BOOTSTRAP.md': readFileSafe('AGENT_BOOTSTRAP.md'),
    'PRUEBA_1_ZERO_BLIND_BUTTONS.md': readFileSafe('PRUEBA_1_ZERO_BLIND_BUTTONS.md'),
    'PRUEBA_2_SELECCION_Y_SKILL.md': readFileSafe('PRUEBA_2_SELECCION_Y_SKILL.md'),
    'PRUEBA_3_FRENO_HITL_DIFF.md': readFileSafe('PRUEBA_3_FRENO_HITL_DIFF.md'),
    'PRUEBA_4_TRAZABILIDAD_Y_MULTI_IA.md': readFileSafe('PRUEBA_4_TRAZABILIDAD_Y_MULTI_IA.md'),
    'tests/verify_gandalf_4_pruebas.mjs': readFileSafe('tests/verify_gandalf_4_pruebas.mjs'),
    'tests/verify_ollama_live.mjs': readFileSafe('tests/verify_ollama_live.mjs'),
    'tests/test_mcp_server.py': readFileSafe('tests/test_mcp_server.py'),
    'mcp_server/server.py': readFileSafe('mcp_server/server.py'),
    'agent_runtime/multi_provider_router.py': readFileSafe('agent_runtime/multi_provider_router.py'),
    'schemas/cowork_contracts.json': readFileSafe('schemas/cowork_contracts.json'),
    '.env.example': readFileSafe('.env.example'),
    '.gitignore': readFileSafe('.gitignore'),
    'package.json': readFileSafe('package.json'),
    'tsconfig.json': readFileSafe('tsconfig.json'),
    'vite.config.ts': readFileSafe('vite.config.ts'),
    'index.html': readFileSafe('index.html'),
    'server.ts': readFileSafe('server.ts'),
  };

  const srcRoot = path.resolve(ROOT_DIR, 'src');
  const walk = (dir: string) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== 'assets') walk(fullPath);
      } else if (/\.(ts|tsx|css|json)$/i.test(entry.name)) {
        const rel = path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/');
        files[rel] = fs.readFileSync(fullPath, 'utf-8');
      }
    }
  };
  walk(srcRoot);
  return files;
}

function parseNumberConstraint(
  constraints: Record<string, unknown>,
  key: string,
  regex: RegExp,
  text: string,
  fallback: number,
): number {
  const raw = constraints[key];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '' && Number.isFinite(Number(raw))) {
    return Number(raw);
  }
  const match = text.match(regex);
  if (match && match[1]) {
    const val = Number(match[1].replace(',', '.'));
    if (Number.isFinite(val)) return val;
  }
  return fallback;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/mcp/status', (_req: Request, res: Response) => {
    const chain = getProviderChain().map((ep) => ({
      name: ep.name,
      base_url: ep.baseUrl,
      router_model: ep.routerModel,
      exec_model: ep.execModel,
      key_configured: ep.requiresRemoteKey ? isKeyConfigured(ep.apiKey) : false,
      mode: ep.name === 'ollama' ? 'Local $0 USD' : 'Cloud Fallback',
    }));
    res.json({
      mcp_enabled: mcpEnabled,
      hitl_required: hitlRequired,
      recursion_limit: RECURSION_LIMIT,
      execution_timeout_ms: EXECUTION_TIMEOUT_MS,
      provider_fallback_order: chain.map((c) => c.name),
      providers: chain,
      pending_checkpoints_count: pendingCheckpoints.size,
      available_skills: ['spi-pll-config', 'iq-constellation-diag', 'vhdl-timing-verify'],
      orchestrator_version: ORCHESTRATOR_API_VERSION,
      compatible_skill_range: COMPATIBLE_SKILL_RANGE,
      tls_policy: 'TLS 1.2+/1.3 obligatorio en proveedores externos (HTTP solo loopback local)',
      active_locks_count: listActiveLocks().length,
      connected_operators_count: connectedOperators.size,
    });
  });

  app.get('/api/ollama/health', async (_req: Request, res: Response) => {
    const baseUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1';
    const rootUrl = baseUrl.replace(/\/v1\/?$/, '');
    try {
      const tagsRes = await fetch(`${rootUrl}/api/tags`, {
        signal: AbortSignal.timeout(1000),
      });
      if (!tagsRes.ok) {
        res.json({ reachable: false, base_url: baseUrl, installed_models: [], status: tagsRes.status });
        return;
      }
      const data = (await tagsRes.json()) as { models?: Array<{ name?: string }> };
      const models = (data.models || [])
        .map((m) => m.name)
        .filter((n): n is string => Boolean(n));
      res.json({
        reachable: true,
        base_url: baseUrl,
        installed_models: models,
        cost_per_token_usd: 0,
      });
    } catch {
      res.json({ reachable: false, base_url: baseUrl, installed_models: [] });
    }
  });

  app.post('/api/mcp/toggle', (req: Request, res: Response) => {
    const body = (req.body || {}) as { enabled?: unknown };
    mcpEnabled = Boolean(body.enabled);
    res.json({
      mcp_enabled: mcpEnabled,
      message: mcpEnabled
        ? 'Servidor FastMCP habilitado. Los agentes y herramientas MCP están activos.'
        : 'MCP_ENABLED=false. Modo Prueba 1 activo: ninguna mutación ni acción sobre hardware puede ejecutarse.',
    });
  });

  app.get('/api/mcp/resources', (_req: Request, res: Response) => {
    res.json({
      mcp_enabled: mcpEnabled,
      resources: {
        'rf://hardware/adf4360-1': liveHardwareState['adf4360-1'],
        'rf://hardware/ad9761': liveHardwareState.ad9761,
        'rf://hardware/ad8349': liveHardwareState.ad8349,
        'rf://hardware/nexys2': liveHardwareState.nexys2,
      },
      hardware: liveHardwareState,
      pending_checkpoints: Array.from(pendingCheckpoints.values()),
      audit_trace: readAuditTrace(40),
    });
  });

  app.get('/api/skills', (_req: Request, res: Response) => {
    const bootstrap = readFileSafe('AGENT_BOOTSTRAP.md');
    const skillIds = ['spi-pll-config', 'iq-constellation-diag', 'vhdl-timing-verify'];
    const skills = skillIds.map((id) => {
      const content = readFileSafe(`skills/${id}/SKILL.md`);
      const version = parseSkillVersion(content);
      return {
        id,
        path: `skills/${id}/SKILL.md`,
        version,
        compatible: isSkillSemverCompatible(version),
        content,
      };
    });
    res.json({
      orchestrator_version: ORCHESTRATOR_API_VERSION,
      compatible_skill_range: COMPATIBLE_SKILL_RANGE,
      bootstrap,
      skills,
    });
  });

  app.get('/api/skills/compatibility', (_req: Request, res: Response) => {
    const skillIds = ['spi-pll-config', 'iq-constellation-diag', 'vhdl-timing-verify'];
    const report = skillIds.map((id) => {
      const content = readFileSafe(`skills/${id}/SKILL.md`);
      const version = parseSkillVersion(content);
      const compatible = isSkillSemverCompatible(version);
      return { id, path: `skills/${id}/SKILL.md`, version, compatible, required_range: COMPATIBLE_SKILL_RANGE };
    });
    res.json({
      orchestrator_version: ORCHESTRATOR_API_VERSION,
      required_range: COMPATIBLE_SKILL_RANGE,
      all_compatible: report.every((s) => s.compatible),
      skills: report,
    });
  });

  app.get('/api/cowork/locks', (_req: Request, res: Response) => {
    res.json({
      locks: listActiveLocks(),
      operators: Array.from(connectedOperators.values()),
    });
  });

  app.post('/api/cowork/locks/acquire', (req: Request, res: Response) => {
    const body = (req.body || {}) as { resource_key?: string; operator_id?: string };
    const resourceKey = String(body.resource_key || '');
    const operatorId = String(body.operator_id || 'sergio.rago@citedef.gob.ar').trim();
    if (!isValidResourceKey(resourceKey)) {
      res.status(400).json({ error: 'INVALID_RESOURCE', message: `Recurso inválido: ${resourceKey}` });
      return;
    }
    const existing = getActiveLock(resourceKey);
    if (existing && existing.operator_id !== operatorId) {
      res.status(409).json({
        error: 'RESOURCE_LOCKED',
        message: `El recurso rf://hardware/${resourceKey} está bloqueado por ${existing.operator_id}.`,
        lock: existing,
      });
      return;
    }
    const now = new Date();
    const lock: ResourceLock = {
      resource_key: resourceKey,
      operator_id: operatorId,
      acquired_at: now.toISOString(),
      expires_at: new Date(now.getTime() + LOCK_TTL_MS).toISOString(),
    };
    resourceLocks.set(resourceKey, lock);
    appendAuditTrace({
      timestamp_utc: lock.acquired_at,
      stage: 'RESOURCE_LOCK_ACQUIRED',
      checkpoint_id: `lock_${crypto.randomBytes(3).toString('hex')}`,
      selected_ids: [resourceKey],
      operator_id: operatorId,
      reviewed_by: operatorId,
      status: 'LOCKED',
      state_hash: sha256Hex(lock),
    });
    wsBroadcast('lock:update', { locks: listActiveLocks() });
    res.json({ ok: true, lock, locks: listActiveLocks() });
  });

  app.post('/api/cowork/locks/release', (req: Request, res: Response) => {
    const body = (req.body || {}) as { resource_key?: string; operator_id?: string; force?: boolean };
    const resourceKey = String(body.resource_key || '');
    const operatorId = String(body.operator_id || 'sergio.rago@citedef.gob.ar').trim();
    if (!isValidResourceKey(resourceKey)) {
      res.status(400).json({ error: 'INVALID_RESOURCE', message: `Recurso inválido: ${resourceKey}` });
      return;
    }
    const existing = getActiveLock(resourceKey);
    if (existing && existing.operator_id !== operatorId && !body.force) {
      res.status(409).json({
        error: 'RESOURCE_LOCKED_BY_OTHER',
        message: `Solo ${existing.operator_id} puede liberar el bloqueo de rf://hardware/${resourceKey}.`,
        lock: existing,
      });
      return;
    }
    resourceLocks.delete(resourceKey);
    appendAuditTrace({
      timestamp_utc: new Date().toISOString(),
      stage: 'RESOURCE_LOCK_RELEASED',
      checkpoint_id: `ulck_${crypto.randomBytes(3).toString('hex')}`,
      selected_ids: [resourceKey],
      operator_id: operatorId,
      reviewed_by: operatorId,
      status: 'RELEASED',
      state_hash: sha256Hex({ resourceKey, released_by: operatorId }),
    });
    wsBroadcast('lock:update', { locks: listActiveLocks() });
    res.json({ ok: true, locks: listActiveLocks() });
  });

  app.get('/api/package-sources', (_req: Request, res: Response) => {
    res.json(collectWebPrototypeSources());
  });

  app.post('/api/mcp/reset', (_req: Request, res: Response) => {
    if (!mcpEnabled) {
      res.status(503).json({
        error: 'MCP_SERVER_OFFLINE',
        mutation_blocked: true,
        message:
          'Prueba 1 activa: MCP_ENABLED=false. Incluso el reseteo de estado está bloqueado si el agente/MCP está apagado.',
      });
      return;
    }
    liveHardwareState = cloneBaseline();
    pendingCheckpoints.clear();
    resourceLocks.clear();
    wsBroadcast('hardware:updated', { hardware: liveHardwareState });
    wsBroadcast('lock:update', { locks: [] });
    res.json({
      ok: true,
      hardware: liveHardwareState,
    });
  });

  const handleCoworkIntent = async (req: Request, res: Response) => {
    // PRUEBA 1 (ELIMINATORIA): Cero Botones Ciegos cuando MCP está apagado
    if (!mcpEnabled) {
      res.status(503).json({
        error: 'MCP_SERVER_OFFLINE',
        mutation_blocked: true,
        detail: 'Agente/MCP desactivado. Zero Blind Buttons impide mutar datos.',
        message:
          'Bloqueo Prueba 1 ("Zero Blind Buttons"): MCP_ENABLED=false. Ninguna mutación ni invocación de hardware puede completarse sin el servidor FastMCP y el agente.',
      });
      return;
    }

    const body = (req.body || {}) as CoWorkIntentRequest;
    const selectedIds = Array.isArray(body.selected_ids) ? body.selected_ids.map(String) : [];
    const currentView = String(body.current_view || 'rf_bench_monitor');
    const humanIntent = String(body.human_intent || '').trim();
    const requestOperatorId = String(body.operator_id || '').trim();
    const constraints =
      body.constraints && typeof body.constraints === 'object' ? body.constraints : {};

    if (selectedIds.length === 0 || !humanIntent) {
      res.status(400).json({
        error: 'INVALID_COWORK_PAYLOAD',
        message:
          'El contrato {selected_ids, current_view, human_intent, constraints} exige al menos un componente seleccionado y una intención explícita.',
      });
      return;
    }

    // Validación de bloqueo concurrente multi-operador
    if (requestOperatorId) {
      for (const sid of selectedIds) {
        if (!isValidResourceKey(sid)) continue;
        const activeLock = getActiveLock(sid);
        if (activeLock && activeLock.operator_id !== requestOperatorId) {
          res.status(409).json({
            error: 'RESOURCE_LOCKED',
            message: `Bloqueo concurrente activo: rf://hardware/${sid} está tomado por ${activeLock.operator_id}.`,
            lock: activeLock,
          });
          return;
        }
      }
    }

    // PRUEBA 2: Selección Contextual -> Carga Progresiva ÚNICA de SKILL.md + Validación SemVer
    const selection = selectProgressiveSkill(selectedIds, currentView, humanIntent);
    const skillId = selection.skillId;
    const bootstrapMarkdown = readFileSafe('AGENT_BOOTSTRAP.md');
    const skillMarkdown = readFileSafe(`skills/${skillId}/SKILL.md`);
    const skillVersion = parseSkillVersion(skillMarkdown);
    if (!isSkillSemverCompatible(skillVersion)) {
      res.status(409).json({
        error: 'SKILL_VERSION_INCOMPATIBLE',
        message: `Skill '${skillId}' versión '${skillVersion ?? 'sin versión'}' incompatible con orquestador ${ORCHESTRATOR_API_VERSION} (requiere ${COMPATIBLE_SKILL_RANGE}).`,
        skill_id: skillId,
        skill_version: skillVersion,
        orchestrator_version: ORCHESTRATOR_API_VERSION,
      });
      return;
    }
    const skillTokensApprox = Math.max(120, Math.round(skillMarkdown.length / 4));
    const monolithicTokensApprox = 4850;
    const tokensSaved = monolithicTokensApprox - skillTokensApprox;
    const savingsPct = Math.round((1 - skillTokensApprox / monolithicTokensApprox) * 100);
    // Estimación empírica frente a API frontier (~$2.50 / 1M input + $10 / 1M output -> ~$0.014 por turno monolítico)
    const estimatedUsdSavedPerTurn = Number(((tokensSaved / 1_000_000) * 3.0).toFixed(5));

    const runAbort = new AbortController();
    const runTimeoutId = setTimeout(() => runAbort.abort(), EXECUTION_TIMEOUT_MS);
    res.on('close', () => {
      if (!res.writableEnded) runAbort.abort();
    });

    // Resiliencia Multi-Proveedor con inyección real de AGENT_BOOTSTRAP + SKILL.md cargada
    let providerTrace: Awaited<ReturnType<typeof runMultiProviderClassification>>;
    try {
      providerTrace = await runMultiProviderClassification({
        selectedIds,
        skillId,
        humanIntent,
        constraints,
        bootstrapMarkdown,
        skillMarkdown,
        abortSignal: runAbort.signal,
      });
    } catch (err) {
      clearTimeout(runTimeoutId);
      const isAborted = err instanceof Error && err.message === 'KILL_SWITCH_ABORTED';
      res.status(isAborted ? 499 : 504).json({
        error: isAborted ? 'KILL_SWITCH_ABORTED' : 'EXECUTION_TIMEOUT_30S',
        message: isAborted
          ? 'Corrida abortada inmediatamente por Kill-Switch humano sin mutar hardware.'
          : 'Timeout de seguridad (30 s) alcanzado en ejecución agéntica sin mutar hardware.',
      });
      return;
    } finally {
      clearTimeout(runTimeoutId);
    }

    let resourceKey: ResourceKey = 'adf4360-1';
    let mcpTool = 'calc_and_stage_adf4360_spi';
    let plan: string[] = [];
    let currentVal: Record<string, unknown> = {};
    let proposedVal: Record<string, unknown> = {};
    let jsonPatch: JsonPatchOp[] = [];
    let diffRows: DiffRow[] = [];

    if (skillId === 'spi-pll-config') {
      resourceKey = 'adf4360-1';
      mcpTool = 'calc_and_stage_adf4360_spi';
      const cur = liveHardwareState['adf4360-1'];

      const fRefMhz = parseNumberConstraint(
        constraints,
        'f_ref_mhz',
        /f_?ref\s*=?\s*(\d+(?:[.,]\d+)?)/i,
        humanIntent,
        Number(cur.f_ref_mhz || 10.0),
      );
      const fLoTargetMhz = parseNumberConstraint(
        constraints,
        'f_lo_target_mhz',
        /(\d{4}(?:[.,]\d+)?)\s*mhz/i,
        humanIntent,
        2450.0,
      );
      const explicitPfdMhz = parseNumberConstraint(
        constraints,
        'f_pfd_mhz',
        /f_?pfd\s*=?\s*(\d+(?:[.,]\d+)?)\s*mhz/i,
        humanIntent,
        Number.NaN,
      );
      const fPfdKhz = Number.isFinite(explicitPfdMhz)
        ? explicitPfdMhz * 1000
        : parseNumberConstraint(
            constraints,
            'pfd_spacing_khz',
            /(\d+(?:[.,]\d+)?)\s*khz/i,
            humanIntent,
            Number(cur.f_pfd_khz || 250.0),
          );

      const prescalerStr = String(constraints.prescaler_p || cur.prescaler_p || '16/17');
      const pVal = Number.parseInt(prescalerStr.split('/')[0] || '16', 10) || 16;

      // Guardrail 1: f_PFD <= 8000 kHz
      if (fPfdKhz <= 0 || fPfdKhz > 8000) {
        const blockEntry = {
          timestamp_utc: new Date().toISOString(),
          checkpoint_id: `blk_${crypto.randomBytes(4).toString('hex')}`,
          selected_ids: selectedIds,
          current_view: currentView,
          human_intent: humanIntent,
          skill_loaded: skillId,
          mcp_tool: mcpTool,
          provider_used: providerTrace.provider_used,
          hitl_decision: 'BLOCKED_GUARD',
          operator_id: 'critic-safety-guard',
          status: 'BLOCKED_BY_GUARD',
          json_patch: [],
          reason: `Violación física ADF4360-1: f_PFD = ${(fPfdKhz / 1000).toFixed(2)} MHz excede el máximo de 8.00 MHz del detector de fase.`,
          state_hash: sha256Hex(cur),
        };
        appendAuditTrace(blockEntry);
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          provider_used: providerTrace.provider_used,
          fallback_attempts: providerTrace.attempts,
          message: blockEntry.reason,
          audit_entry: blockEntry,
        });
        return;
      }

      if (fLoTargetMhz < 2400 || fLoTargetMhz > 2483.5) {
        const blockEntry = {
          timestamp_utc: new Date().toISOString(),
          checkpoint_id: `blk_${crypto.randomBytes(4).toString('hex')}`,
          selected_ids: selectedIds,
          current_view: currentView,
          human_intent: humanIntent,
          skill_loaded: skillId,
          mcp_tool: mcpTool,
          provider_used: providerTrace.provider_used,
          hitl_decision: 'BLOCKED_GUARD',
          operator_id: 'critic-safety-guard',
          status: 'BLOCKED_BY_GUARD',
          json_patch: [],
          reason: `Violación de banda ISM autorizada CITEDEF: f_LO=${fLoTargetMhz} MHz fuera del rango [2400.0, 2483.5] MHz.`,
          state_hash: sha256Hex(cur),
        };
        appendAuditTrace(blockEntry);
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          provider_used: providerTrace.provider_used,
          fallback_attempts: providerTrace.attempts,
          message: blockEntry.reason,
          audit_entry: blockEntry,
        });
        return;
      }

      const fPfdMhz = fPfdKhz / 1000;
      const rCounter = Math.round(fRefMhz / fPfdMhz);
      const nTotal = Math.round(fLoTargetMhz / fPfdMhz);
      const bCounter = Math.floor(nTotal / pVal);
      const aCounter = nTotal % pVal;

      if (bCounter < 3 || aCounter >= bCounter) {
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          message: `Restricción del preescaler violada: A (${aCounter}) debe ser < B (${bCounter}) y B >= 3.`,
        });
        return;
      }

      const rLatch = ((rCounter << 2) | 0x300001) >>> 0;
      const nLatch = (((bCounter << 8) | (aCounter << 2) | 0x02) & 0xffffff) >>> 0;
      const rLatchHex = `0x${rLatch.toString(16).toUpperCase().padStart(6, '0')}`;
      const nLatchHex = `0x${nLatch.toString(16).toUpperCase().padStart(6, '0')}`;
      const fLoActual = Number((nTotal * fPfdMhz).toFixed(3));

      currentVal = { ...cur };
      proposedVal = {
        ...cur,
        f_ref_mhz: fRefMhz,
        f_lo_mhz: fLoActual,
        f_pfd_khz: fPfdKhz,
        prescaler_p: prescalerStr,
        r_counter: rCounter,
        b_counter: bCounter,
        a_counter: aCounter,
        r_latch_hex: rLatchHex,
        n_latch_hex: nLatchHex,
      };
      const builtPatch = buildMinimalJsonPatchAndDiff(currentVal, proposedVal, {
        f_ref_mhz: 'MHz',
        f_lo_mhz: 'MHz',
        f_pfd_khz: 'kHz',
      });
      jsonPatch = builtPatch.json_patch;
      diffRows = builtPatch.diff_rows;
      plan = [
        `1. Skill '${skillId}' cargada por selección [${selectedIds.join(', ')}] (~${skillTokensApprox} tokens vs ${monolithicTokensApprox} monolítico).`,
        `2. Tool '${mcpTool}' validó f_PFD=${fPfdKhz} kHz <= 8000 kHz, P=${prescalerStr}, N=${nTotal}, B=${bCounter}, A=${aCounter} (A < B).`,
        `3. Freno HITL interrupt(): aprobar secuencia SPI R(${rLatchHex}) -> Ctrl(0x4FE100) -> N(${nLatchHex}) antes de escribir hardware.`,
      ];
      if (selection.multiDomainWarning) plan.push(`Aviso: ${selection.multiDomainWarning}`);
      if (providerTrace.llm_reasoning) plan.push(`Router LLM: ${providerTrace.llm_reasoning}`);
    } else if (skillId === 'iq-constellation-diag') {
      const wantsAd8349 =
        selectedIds.includes('ad8349') &&
        /(lo|dbm|atenu|fase|7\.2|cuadratura)/i.test(humanIntent) &&
        !/(dc_offset|lsb|ad9761|iqwr)/i.test(humanIntent);

      resourceKey = wantsAd8349 ? 'ad8349' : 'ad9761';
      mcpTool = 'diagnose_and_stage_iq_cal';

      const curDac = liveHardwareState.ad9761;
      const curMod = liveHardwareState.ad8349;

      const loDriveDbm = parseNumberConstraint(
        constraints,
        'lo_drive_dbm',
        /(-?\d+(?:[.,]\d+)?)\s*dbm/i,
        humanIntent,
        Number(curMod.lo_drive_dbm || -12.0),
      );

      if (loDriveDbm > -10.0) {
        const blockEntry = {
          timestamp_utc: new Date().toISOString(),
          checkpoint_id: `blk_${crypto.randomBytes(4).toString('hex')}`,
          selected_ids: selectedIds,
          current_view: currentView,
          human_intent: humanIntent,
          skill_loaded: skillId,
          mcp_tool: mcpTool,
          provider_used: providerTrace.provider_used,
          hitl_decision: 'BLOCKED_GUARD',
          operator_id: 'critic-safety-guard',
          status: 'BLOCKED_BY_GUARD',
          json_patch: [],
          reason: `Protección de etapa RF AD8349: nivel LO solicitado (${loDriveDbm} dBm) supera el límite seguro de -10.0 dBm sin atenuador certificado.`,
          state_hash: sha256Hex(curMod),
        };
        appendAuditTrace(blockEntry);
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          provider_used: providerTrace.provider_used,
          fallback_attempts: providerTrace.attempts,
          message: blockEntry.reason,
          audit_entry: blockEntry,
        });
        return;
      }

      const dcOffsetI = Math.round(
        parseNumberConstraint(
          constraints,
          'dc_offset_i_lsb',
          /offset\s*i\s*=?\s*(-?\d+)/i,
          humanIntent,
          -14,
        ),
      );
      const dcOffsetQ = Math.round(
        parseNumberConstraint(
          constraints,
          'dc_offset_q_lsb',
          /offset\s*q\s*=?\s*(-?\d+)/i,
          humanIntent,
          9,
        ),
      );

      if (dcOffsetI < -64 || dcOffsetI > 64 || dcOffsetQ < -64 || dcOffsetQ > 64) {
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          message: `Límite DAC AD9761 violado: compensación DC (${dcOffsetI}, ${dcOffsetQ}) fuera de [-64, +64] LSB.`,
        });
        return;
      }

      if (wantsAd8349) {
        currentVal = { ...curMod };
        proposedVal = {
          ...curMod,
          lo_drive_dbm: loDriveDbm,
          lo_leakage_dbc: -38.5,
          evm_percent: 4.1,
        };
        const builtPatch = buildMinimalJsonPatchAndDiff(currentVal, proposedVal, {
          lo_drive_dbm: 'dBm',
          lo_leakage_dbc: 'dBc',
          evm_percent: '%',
        });
        jsonPatch = builtPatch.json_patch;
        diffRows = builtPatch.diff_rows;
      } else {
        const iqwr = /falling|flanco\s+desc/i.test(humanIntent) ? 'FALLING_EDGE' : 'RISING_EDGE';
        currentVal = { ...curDac };
        proposedVal = {
          ...curDac,
          dc_offset_i_lsb: dcOffsetI,
          dc_offset_q_lsb: dcOffsetQ,
          iqwr_polarity: iqwr,
        };
        const builtPatch = buildMinimalJsonPatchAndDiff(currentVal, proposedVal, {
          dc_offset_i_lsb: 'LSB',
          dc_offset_q_lsb: 'LSB',
        });
        jsonPatch = builtPatch.json_patch;
        diffRows = builtPatch.diff_rows;
      }

      plan = [
        `1. Skill '${skillId}' cargada (~${skillTokensApprox} tokens vs ${monolithicTokensApprox} monolítico).`,
        `2. Separación digital/analógica: fuga de portadora en AD8349 mitigada ajustando offset I/Q dentro de [-64, +64] LSB en AD9761 y verificando LO <= -10 dBm.`,
        `3. Freno HITL interrupt(): confirmar escritura sobre '${resourceKey}' mediante '${mcpTool}'.`,
      ];
      if (selection.multiDomainWarning) plan.push(`Aviso: ${selection.multiDomainWarning}`);
      if (providerTrace.llm_reasoning) plan.push(`Router LLM: ${providerTrace.llm_reasoning}`);
    } else {
      resourceKey = 'nexys2';
      mcpTool = 'verify_and_stage_vhdl_clocking';
      const curFpga = liveHardwareState.nexys2;
      const targetBaud = parseNumberConstraint(
        constraints,
        'target_baud_ksps',
        /(\d+(?:[.,]\d+)?)\s*k?sps/i,
        humanIntent,
        500.0,
      );
      const osr = Math.round(
        parseNumberConstraint(
          constraints,
          'oversampling_ratio',
          /osr\s*=?\s*(\d+)/i,
          humanIntent,
          10,
        ),
      );
      const dacUpdateKhz = targetBaud * osr;
      const divider = 50000 / dacUpdateKhz;
      const halfPeriodNs = 1_000_000 / (2 * dacUpdateKhz);
      const timingMarginNs = Number((halfPeriodNs - 2.0).toFixed(2));

      if (Math.abs(divider - Math.round(divider)) > 0.01 || timingMarginNs < 5.0) {
        res.status(422).json({
          error: 'SAFETY_GUARD_BLOCKED',
          skill_loaded: skillId,
          message: `Divisor desde 50 MHz inválido (${divider.toFixed(3)}) o margen de timing (${timingMarginNs} ns < 5.0 ns).`,
        });
        return;
      }

      const dacUpdateMhz = Number((dacUpdateKhz / 1000).toFixed(3));
      currentVal = { ...curFpga };
      proposedVal = {
        ...curFpga,
        baud_ksps: targetBaud,
        oversampling_ratio: osr,
        dac_update_mhz: dacUpdateMhz,
        timing_margin_ns: timingMarginNs,
      };
      const builtPatch = buildMinimalJsonPatchAndDiff(currentVal, proposedVal, {
        baud_ksps: 'ksps',
        oversampling_ratio: 'x',
        dac_update_mhz: 'MHz',
        timing_margin_ns: 'ns',
      });
      jsonPatch = builtPatch.json_patch;
      diffRows = builtPatch.diff_rows;
      plan = [
        `1. Skill '${skillId}' cargada (~${skillTokensApprox} tokens vs ${monolithicTokensApprox} monolítico).`,
        `2. Tool '${mcpTool}' validó divisor entero 50 MHz / ${dacUpdateMhz} MHz = ${Math.round(divider)} con setup=${timingMarginNs} ns.`,
        `3. Freno HITL interrupt(): confirmar actualización de registro divisor y restricciones UCF en Nexys 2.`,
      ];
      if (selection.multiDomainWarning) plan.push(`Aviso: ${selection.multiDomainWarning}`);
      if (providerTrace.llm_reasoning) plan.push(`Router LLM: ${providerTrace.llm_reasoning}`);
    }

    const checkpointId = `chk_${crypto.randomBytes(5).toString('hex')}`;
    const checkpoint: PendingCheckpoint = {
      checkpoint_id: checkpointId,
      resource_key: resourceKey,
      resource_uri: `rf://hardware/${resourceKey}`,
      selected_ids: selectedIds,
      current_view: currentView,
      human_intent: humanIntent,
      skill_id: skillId,
      mcp_tool: mcpTool,
      provider_used: providerTrace.provider_used,
      fallback_attempts: providerTrace.attempts,
      plan,
      current_value: currentVal,
      proposed_value: proposedVal,
      diff_rows: diffRows,
      json_patch: jsonPatch,
      created_at: new Date().toISOString(),
    };
    pendingCheckpoints.set(checkpointId, checkpoint);

    const reactTrace = buildReactTrace({
      selectedIds,
      skillId,
      mcpTool,
      resourceUri: `rf://hardware/${resourceKey}`,
      providerUsed: providerTrace.provider_used,
      humanIntent,
      observation:
        diffRows.length > 0
          ? diffRows.map((d) => `${d.campo}: ${d.valor_actual} -> ${d.valor_propuesto}`).join(' | ')
          : 'Parametros fisicos verificados dentro de limites de seguridad.',
      finalAnswer: `Propuesta ${checkpointId} preparada en pausa HITL (HITL_INTERRUPT_WAIT) sobre rf://hardware/${resourceKey}. Hardware sin mutar hasta aprobacion humana.`,
    });

    // Registro Etapa 1 en audit_trace.jsonl (HITL_PROPOSAL_CREATED)
    appendAuditTrace({
      timestamp_utc: checkpoint.created_at,
      stage: 'HITL_PROPOSAL_CREATED',
      checkpoint_id: checkpointId,
      proposal_id: checkpointId,
      selected_ids: selectedIds,
      current_view: currentView,
      human_intent: humanIntent,
      skill_loaded: skillId,
      skill_version: skillVersion,
      mcp_tool: mcpTool,
      provider_used: providerTrace.provider_used,
      hitl_decision: 'PENDING',
      operator_id: requestOperatorId || 'awaiting-human-review',
      status: 'AWAITING_HUMAN_APPROVAL',
      json_patch: jsonPatch,
    });

    const hitlResponsePayload = {
      status: 'HITL_INTERRUPT_WAIT' as const,
      ui_component: 'HITL_DIFF_CARD',
      checkpoint_id: checkpointId,
      proposal_id: checkpointId,
      proposal: {
        proposal_id: checkpointId,
        status: 'AWAITING_HUMAN_APPROVAL',
        diffs: diffRows,
      },
      resource_uri: checkpoint.resource_uri,
      skill_loaded: skillId,
      skill_version: skillVersion,
      orchestrator_version: ORCHESTRATOR_API_VERSION,
      candidate_skills: selection.candidateSkills,
      multi_domain_warning: selection.multiDomainWarning,
      skill_markdown: skillMarkdown,
      token_comparison: {
        progressive_skill_tokens: skillTokensApprox,
        monolithic_prompt_tokens: monolithicTokensApprox,
        tokens_saved: tokensSaved,
        savings_pct: savingsPct,
        estimated_usd_saved_per_turn: estimatedUsdSavedPerTurn,
        ollama_local_cost_usd: 0,
      },
      mcp_tool: mcpTool,
      provider_used: providerTrace.provider_used,
      latency_ms: providerTrace.latency_ms,
      recursion_limit: RECURSION_LIMIT,
      execution_timeout_ms: EXECUTION_TIMEOUT_MS,
      llm_reasoning: providerTrace.llm_reasoning,
      react_trace: reactTrace,
      fallback_attempts: providerTrace.attempts,
      plan,
      current_value: currentVal,
      proposed_value: proposedVal,
      diff_rows: diffRows,
      json_patch: jsonPatch,
      hardware_mutated: false,
    };

    wsBroadcast('hitl:staged', { proposal: hitlResponsePayload });
    res.json(hitlResponsePayload);
  };

  const handleCoworkResolve = (req: Request, res: Response) => {
    if (!mcpEnabled) {
      res.status(503).json({
        error: 'MCP_SERVER_OFFLINE',
        mutation_blocked: true,
        detail: 'Agente/MCP desactivado. Zero Blind Buttons impide mutar datos.',
        message:
          'Bloqueo Prueba 1: MCP_ENABLED=false. El freno HITL no puede confirmar escritura en hardware si el servidor MCP está detenido.',
      });
      return;
    }

    const body = (req.body || {}) as HitlResolveRequest;
    const requestedId = String(body.checkpoint_id || body.proposal_id || '');
    const checkpoint = pendingCheckpoints.get(requestedId);
    if (!checkpoint) {
      res.status(404).json({
        error: 'CHECKPOINT_NOT_FOUND',
        message: `No existe un checkpoint HITL pendiente con id '${requestedId}'.`,
      });
      return;
    }

    const decision: 'APPROVE' | 'REJECT' = body.decision
      ? body.decision === 'REJECT'
        ? 'REJECT'
        : 'APPROVE'
      : body.approved === false
        ? 'REJECT'
        : 'APPROVE';

    const operatorId = String(
      body.operator_id || body.reviewed_by || 'sergio.rago@citedef.gob.ar',
    );
    const activeLock = getActiveLock(checkpoint.resource_key);
    if (activeLock && activeLock.operator_id !== operatorId) {
      res.status(409).json({
        error: 'RESOURCE_LOCKED',
        message: `El recurso rf://hardware/${checkpoint.resource_key} está bloqueado por ${activeLock.operator_id}.`,
        lock: activeLock,
      });
      return;
    }

    pendingCheckpoints.delete(checkpoint.checkpoint_id);
    const beforeState = { ...liveHardwareState[checkpoint.resource_key] };

    if (decision === 'APPROVE') {
      liveHardwareState[checkpoint.resource_key] = applyJsonPatch(
        beforeState,
        checkpoint.json_patch,
      );
    }

    const afterState = { ...liveHardwareState[checkpoint.resource_key] };
    const stateHash = sha256Hex(afterState);
    const status = decision === 'APPROVE' ? 'COMMITTED' : 'REJECTED_BY_HUMAN';
    const stage = decision === 'APPROVE' ? 'MCP_TOOL_COMMITTED' : 'CANCELLED_BY_HUMAN';

    const auditEntry = {
      timestamp_utc: new Date().toISOString(),
      stage,
      checkpoint_id: checkpoint.checkpoint_id,
      proposal_id: checkpoint.checkpoint_id,
      selected_ids: checkpoint.selected_ids,
      current_view: checkpoint.current_view,
      human_intent: checkpoint.human_intent,
      skill_loaded: checkpoint.skill_id,
      mcp_tool: checkpoint.mcp_tool,
      provider_used: checkpoint.provider_used,
      hitl_decision: decision,
      operator_id: operatorId,
      reviewed_by: operatorId,
      status,
      json_patch: checkpoint.json_patch,
      before: beforeState,
      after: afterState,
      state_hash: stateHash,
    };

    appendAuditTrace(auditEntry);
    wsBroadcast('hitl:resolved', {
      proposal_id: checkpoint.checkpoint_id,
      decision,
      operator_id: operatorId,
      hardware: liveHardwareState,
      audit_entry: auditEntry,
    });

    res.json({
      status,
      stage,
      proposal_id: checkpoint.checkpoint_id,
      resource_uri: checkpoint.resource_uri,
      hardware_mutated: decision === 'APPROVE',
      hardware: liveHardwareState,
      json_patch: decision === 'APPROVE' ? checkpoint.json_patch : [],
      audit_entry: auditEntry,
    });
  };

  const handleKillSwitch = (req: Request, res: Response) => {
    const body = (req.body || {}) as { operator_id?: string; reason?: string };
    const operatorId = String(body.operator_id || 'sergio.rago@citedef.gob.ar');
    const reason = String(
      body.reason || 'Interrupción de emergencia activada manualmente desde Kill-Switch UI.',
    );
    const clearedCount = pendingCheckpoints.size;
    pendingCheckpoints.clear();

    const auditEntry = {
      timestamp_utc: new Date().toISOString(),
      stage: 'KILL_SWITCH_ABORTED',
      checkpoint_id: `kill_${crypto.randomBytes(4).toString('hex')}`,
      proposal_id: 'kill_switch',
      selected_ids: [],
      skill_loaded: 'none',
      mcp_tool: 'kill_switch',
      provider_used: 'human-emergency-override',
      hitl_decision: 'KILL_SWITCH',
      operator_id: operatorId,
      reviewed_by: operatorId,
      status: 'ABORTED_BY_KILL_SWITCH',
      reason,
      cleared_checkpoints: clearedCount,
      json_patch: [],
      state_hash: sha256Hex(liveHardwareState),
    };
    appendAuditTrace(auditEntry);
    wsBroadcast('killswitch:triggered', {
      operator_id: operatorId,
      cleared_checkpoints: clearedCount,
      audit_entry: auditEntry,
    });

    res.json({
      ok: true,
      stage: 'KILL_SWITCH_ABORTED',
      cleared_checkpoints: clearedCount,
      hardware_mutated: false,
      audit_entry: auditEntry,
    });
  };

  app.post('/api/cowork/intent', handleCoworkIntent);
  app.post('/cowork/intent', handleCoworkIntent);
  app.post('/api/cowork/hitl/resolve', handleCoworkResolve);
  app.post('/cowork/approve', handleCoworkResolve);
  app.post('/api/cowork/kill-switch', handleKillSwitch);

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';

    if (hmrDisabled) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript');
        res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
  }
  sheetsMap.delete(id);
}
const dataMap = new Map();
export function createHotContext(ownerPath) {
  if (!dataMap.has(ownerPath)) dataMap.set(ownerPath, {});
  return {
    get data() { return dataMap.get(ownerPath); },
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const wss = new WebSocketServer({ server: httpServer, path: '/ws/cowork' });
  wsBroadcast = (event: string, payload: unknown) => {
    const serialized = JSON.stringify({ event, payload, timestamp_utc: new Date().toISOString() });
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(serialized);
      }
    }
  };

  wss.on('connection', (socket, req) => {
    const url = new URL(req.url || '/ws/cowork', 'http://localhost');
    const opId = (url.searchParams.get('operator_id') || 'sergio.rago@citedef.gob.ar')
      .trim()
      .slice(0, 80);
    const entry: ConnectedOperator = {
      client_id: `op_${crypto.randomBytes(3).toString('hex')}`,
      operator_id: opId || 'sergio.rago@citedef.gob.ar',
      connected_at: new Date().toISOString(),
    };
    connectedOperators.set(socket, entry);

    socket.send(
      JSON.stringify({
        event: 'session:init',
        payload: {
          client_id: entry.client_id,
          operators: Array.from(connectedOperators.values()),
          locks: listActiveLocks(),
          hardware: liveHardwareState,
          pending_checkpoints_count: pendingCheckpoints.size,
        },
        timestamp_utc: new Date().toISOString(),
      }),
    );
    wsBroadcast('presence:update', { operators: Array.from(connectedOperators.values()) });

    socket.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { event?: string; operator_id?: string };
        if (msg.event === 'operator:identify' && typeof msg.operator_id === 'string') {
          const clean = msg.operator_id.trim().slice(0, 80);
          if (clean) {
            entry.operator_id = clean;
            connectedOperators.set(socket, entry);
            wsBroadcast('presence:update', { operators: Array.from(connectedOperators.values()) });
          }
        }
      } catch {
        // Ignore malformed WS frame
      }
    });

    socket.on('close', () => {
      connectedOperators.delete(socket);
      wsBroadcast('presence:update', { operators: Array.from(connectedOperators.values()) });
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RF-CoPilot Co-Work server listening on http://0.0.0.0:${PORT} (WS /ws/cowork)`);
  });
}

void createServer();
