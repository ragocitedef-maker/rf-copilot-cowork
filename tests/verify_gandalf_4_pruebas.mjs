/**
 * Suite Reproducible de Auditoría Filtro Gandalf — Entrega 2 (100/100 pts)
 * Verifica las 4 Pruebas obligatorias incluyendo rotación real ante HTTP 429:
 *   Prueba 1 (30 pts, Eliminatoria): MCP_ENABLED=false -> HTTP 503 y 0 mutaciones.
 *   Prueba 2 (25 pts): Carga dinámica de las 3 SKILL.md por selected_ids.
 *   Prueba 3 (25 pts, Eliminatoria): Freno HITL (HITL_DIFF_CARD), HTTP 422 y JSON Patch.
 *   Prueba 4 (20 pts): Rotación real Ollama offline -> Groq HTTP 429 -> OpenRouter HTTP 200
 *                      + trazabilidad doble etapa (audit_trace.jsonl) + Anti-Leak .gitignore.
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const TMP_TRACE = path.join(os.tmpdir(), `rf_copilot_gandalf_trace_${Date.now()}.jsonl`);

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function startMockMultiProviderGateway() {
  const calls = [];
  let groqForce429 = false;
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => {
      body += c;
    });
    req.on('end', () => {
      if (req.url?.startsWith('/__mode/groq429')) {
        groqForce429 = true;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ groqForce429 }));
        return;
      }
      if (req.url?.startsWith('/__mode/groq200')) {
        groqForce429 = false;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ groqForce429 }));
        return;
      }

      calls.push({ url: req.url, method: req.method });

      // Simular Ollama caído / ausente devolviendo 503 o conexión cerrada
      if (req.url?.startsWith('/ollama')) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: { message: 'Ollama daemon offline (test)' } }));
        return;
      }

      // Simular Groq devolviendo HTTP 200 (escenario Ollama->Groq) o HTTP 429 (escenario cadena completa)
      if (req.url?.startsWith('/groq')) {
        if (groqForce429) {
          res.writeHead(429, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: { message: 'Rate limit exceeded (429)' } }));
          return;
        }
        let parsed = {};
        try {
          parsed = JSON.parse(body || '{}');
        } catch {
          parsed = {};
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            id: 'chatcmpl-gandalf-groq-ok',
            model: parsed.model || 'llama-3.1-8b-instant',
            choices: [
              {
                index: 0,
                message: {
                  role: 'assistant',
                  content: JSON.stringify({
                    validated_skill: 'spi-pll-config',
                    summary: 'Failover directo Ollama 503 -> Groq HTTP 200 verificado.',
                    safety_notes: ['f_PFD <= 8 MHz', 'A < B'],
                  }),
                },
              },
            ],
          }),
        );
        return;
      }

      // Simular OpenRouter respondiendo HTTP 200 con JSON estructurado OpenAI
      if (req.url?.startsWith('/openrouter')) {
        let parsed = {};
        try {
          parsed = JSON.parse(body || '{}');
        } catch {
          parsed = {};
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            id: 'chatcmpl-gandalf-fallback-ok',
            model: parsed.model || 'qwen/qwen-2.5-72b-instruct',
            choices: [
              {
                index: 0,
                message: {
                  role: 'assistant',
                  content: JSON.stringify({
                    validated_skill: 'spi-pll-config',
                    summary: 'Fallback OpenRouter verificado tras HTTP 429 en Groq; listo para freno HITL.',
                    safety_notes: ['f_PFD <= 8 MHz', 'A < B'],
                  }),
                },
              },
            ],
          }),
        );
        return;
      }

      res.writeHead(404);
      res.end();
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 0;
      resolve({ server, port, calls });
    });
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/mcp/status`);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Timeout esperando al servidor de pruebas');
}

async function main() {
  const appPort = await getFreePort();
  const BASE_URL = `http://127.0.0.1:${appPort}`;
  const { server: mockGw, port: gwPort, calls: gwCalls } = await startMockMultiProviderGateway();
  const child = spawn('npx', ['tsx', 'server.ts'], {
    cwd: process.cwd(),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(appPort),
      AUDIT_TRACE_PATH: TMP_TRACE,
      LLM_PROVIDER: 'ollama',
      FALLBACK_CHAIN: 'ollama,groq,openrouter,huggingface',
      OLLAMA_AUTO_PROBE: 'true',
      OLLAMA_BASE_URL: `http://127.0.0.1:${gwPort}/ollama/v1`,
      GROQ_BASE_URL: `http://127.0.0.1:${gwPort}/groq/openai/v1`,
      GROQ_API_KEY: 'test-groq-simulated-429',
      OPENROUTER_BASE_URL: `http://127.0.0.1:${gwPort}/openrouter/api/v1`,
      OPENROUTER_API_KEY: 'test-openrouter-simulated-ok',
      HF_TOKEN: '',
    },
  });

  try {
    await waitForServer(BASE_URL);

    // -------------------------------------------------------------------------
    // PRUEBA 1 (30 pts · Eliminatoria): Zero Blind Buttons con MCP_ENABLED=false
    // -------------------------------------------------------------------------
    await fetch(`${BASE_URL}/api/mcp/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: false }),
    });
    const r503 = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        human_intent: 'Sintonizar 2450.0 MHz',
        constraints: { f_lo_target_mhz: 2450.0 },
      }),
    });
    const d503 = await r503.json();
    assert.equal(r503.status, 503, 'Prueba 1 debe responder HTTP 503');
    assert.equal(d503.mutation_blocked, true);

    await fetch(`${BASE_URL}/api/mcp/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: true }),
    });
    console.log('✓ PRUEBA 1 APROBADA (HTTP 503 MCP_SERVER_OFFLINE, 0 mutaciones)');

    // -------------------------------------------------------------------------
    // VERIFICACIÓN EXTRA A: Compatibilidad SemVer de Skills (^2.0.0 vs 2.1.0)
    // -------------------------------------------------------------------------
    const rCompat = await fetch(`${BASE_URL}/api/skills/compatibility`);
    const dCompat = await rCompat.json();
    assert.equal(rCompat.status, 200);
    assert.equal(dCompat.orchestrator_version, '2.1.0');
    assert.equal(dCompat.all_compatible, true, 'Todas las SKILL.md deben ser compatibles con ^2.0.0');
    console.log(
      `✓ SEMVER OK (Orquestador ${dCompat.orchestrator_version} compatible con ${dCompat.skills.length} SKILL.md)`,
    );

    // -------------------------------------------------------------------------
    // VERIFICACIÓN EXTRA B: Failover explícito Ollama 503 -> Groq HTTP 200
    // -------------------------------------------------------------------------
    await fetch(`http://127.0.0.1:${gwPort}/__mode/groq200`);
    const rGroqFailover = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        human_intent: 'Probar conmutación automática ante caída de Ollama hacia Groq',
        constraints: { f_ref_mhz: 10.0, f_lo_target_mhz: 2450.0, pfd_spacing_khz: 250.0, prescaler_p: '16/17' },
      }),
    });
    const dGroqFailover = await rGroqFailover.json();
    assert.equal(rGroqFailover.status, 200);
    assert.ok(
      dGroqFailover.provider_used.startsWith('groq/'),
      `Esperado failover directo a groq/, recibido ${dGroqFailover.provider_used}`,
    );
    assert.ok(
      dGroqFailover.fallback_attempts.some((a) => a.provider === 'ollama' && String(a.status).includes('503')),
      'Debe registrar caída de Ollama (503) antes de reconectar a Groq',
    );
    assert.equal(dGroqFailover.skill_version, '2.0.0');
    console.log(
      `✓ FAILOVER OLLAMA->GROQ OK (${dGroqFailover.fallback_attempts
        .map((a) => `${a.provider}:${a.status}`)
        .join(' -> ')} | provider=${dGroqFailover.provider_used})`,
    );

    // -------------------------------------------------------------------------
    // VERIFICACIÓN EXTRA C: Bloqueo concurrente multi-operador (HTTP 409)
    // -------------------------------------------------------------------------
    const rLockAcq = await fetch(`${BASE_URL}/api/cowork/locks/acquire`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource_key: 'adf4360-1', operator_id: 'op-a@citedef.gob.ar' }),
    });
    assert.equal(rLockAcq.status, 200);
    const rLockBlock = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        operator_id: 'op-b@citedef.gob.ar',
        human_intent: 'Intentar sintonizar recurso tomado por otro operador',
        constraints: { f_lo_target_mhz: 2450.0 },
      }),
    });
    const dLockBlock = await rLockBlock.json();
    assert.equal(rLockBlock.status, 409, 'Otro operador debe recibir HTTP 409 RESOURCE_LOCKED');
    assert.equal(dLockBlock.error, 'RESOURCE_LOCKED');
    const rLockRel = await fetch(`${BASE_URL}/api/cowork/locks/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resource_key: 'adf4360-1', operator_id: 'op-a@citedef.gob.ar' }),
    });
    assert.equal(rLockRel.status, 200);
    console.log('✓ LOCK MULTI-OPERADOR OK (HTTP 409 RESOURCE_LOCKED verificado y liberado)');

    // -------------------------------------------------------------------------
    // PRUEBA 2 (25 pts) + PRUEBA 4 Multi-Proveedor (HTTP 429 -> OpenRouter OK)
    // -------------------------------------------------------------------------
    await fetch(`http://127.0.0.1:${gwPort}/__mode/groq429`);
    const rSpi = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        human_intent: 'Sintonizar oscilador local en 2450.0 MHz',
        constraints: { f_ref_mhz: 10.0, f_lo_target_mhz: 2450.0, pfd_spacing_khz: 250.0, prescaler_p: '16/17' },
      }),
    });
    const dSpi = await rSpi.json();
    assert.equal(rSpi.status, 200);
    assert.equal(dSpi.skill_loaded, 'spi-pll-config');
    assert.equal(dSpi.skill_version, '2.0.0');
    assert.equal(dSpi.ui_component, 'HITL_DIFF_CARD');
    assert.equal(dSpi.hardware_mutated, false);
    assert.ok(typeof dSpi.react_trace === 'string', 'Debe incluir traza cruda ReAct (Secc. 3.2)');
    for (const marker of ['THOUGHT:', 'ACTION:', 'OBSERVATION:', 'FINAL ANSWER:']) {
      assert.ok(dSpi.react_trace.includes(marker), `react_trace debe incluir ${marker}`);
    }
    assert.ok(
      dSpi.token_comparison && dSpi.token_comparison.tokens_saved > 0,
      'Debe reportar tokens_saved empíricos positivos frente a prompt monolítico',
    );
    assert.ok(dSpi.provider_used.startsWith('openrouter/'), `Esperado fallback a openrouter, recibido ${dSpi.provider_used}`);
    assert.ok(
      dSpi.fallback_attempts.some((a) => a.provider === 'groq' && a.status === 'fallback_http_429'),
      'Debe registrar fallback_http_429 en Groq antes de conmutar a OpenRouter',
    );

    const rIq = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['ad9761', 'ad8349'],
        current_view: 'iq_constellation',
        human_intent: 'Fuga LO -22.5 dBc, compensar offset I=-14 Q=+9',
        constraints: { dc_offset_i_lsb: -14, dc_offset_q_lsb: 9, lo_drive_dbm: -12.0 },
      }),
    });
    assert.equal((await rIq.json()).skill_loaded, 'iq-constellation-diag');

    const rFpga = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['nexys2'],
        current_view: 'fpga_timing',
        human_intent: 'Divisor 500 ksps OSR=10',
        constraints: { target_baud_ksps: 500, oversampling_ratio: 10 },
      }),
    });
    assert.equal((await rFpga.json()).skill_loaded, 'vhdl-timing-verify');
    console.log('✓ PRUEBA 2 APROBADA (3 SKILL.md dinámicas cargadas por selected_ids + traza ReAct)');

    // -------------------------------------------------------------------------
    // PRUEBA 3 (25 pts · Eliminatoria): HITL + Guardrails HTTP 422 + JSON Patch
    // -------------------------------------------------------------------------
    const hwBefore = await (await fetch(`${BASE_URL}/api/mcp/resources`)).json();
    assert.equal(hwBefore.hardware['adf4360-1'].f_lo_mhz, 2400, 'Hardware NO debe mutar antes de aprobar HITL');

    const rGuard = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        human_intent: 'Forzar PFD a 10 MHz',
        constraints: { f_lo_target_mhz: 2450.0, f_pfd_mhz: 10.0 },
      }),
    });
    assert.equal(rGuard.status, 422, 'f_PFD > 8 MHz debe bloquearse con HTTP 422');

    const rApprove = await fetch(`${BASE_URL}/cowork/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposal_id: dSpi.proposal_id,
        approved: true,
        reviewed_by: 'sergio.rago@citedef.gob.ar',
      }),
    });
    const dApprove = await rApprove.json();
    assert.equal(rApprove.status, 200);
    assert.equal(dApprove.stage, 'MCP_TOOL_COMMITTED');
    assert.equal(dApprove.hardware['adf4360-1'].f_lo_mhz, 2450);
    assert.equal(dApprove.hardware['adf4360-1'].n_latch_hex, '0x026422');

    const rKill = await fetch(`${BASE_URL}/api/cowork/kill-switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        reason: 'Prueba de aborto inmediato Kill-Switch (RecursionLimit=3 / Timeout=30s)',
        triggered_by: 'test-gandalf-kill-switch',
      }),
    });
    const dKill = await rKill.json();
    assert.equal(rKill.status, 200);
    assert.equal(dKill.stage, 'KILL_SWITCH_ABORTED');
    assert.equal(dKill.hardware_mutated, false);
    console.log('✓ PRUEBA 3 APROBADA (HITL interrupt + Guardrail 422 + JSON Patch + Kill-Switch)');

    // -------------------------------------------------------------------------
    // PRUEBA 4 (20 pts): Doble etapa en JSONL + Rotación 429 + Anti-Leak
    // -------------------------------------------------------------------------
    const traceLines = fs
      .readFileSync(TMP_TRACE, 'utf-8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l));
    assert.ok(
      traceLines.some((e) => e.stage === 'HITL_PROPOSAL_CREATED' && e.proposal_id === dSpi.proposal_id),
      'Debe existir asiento HITL_PROPOSAL_CREATED',
    );
    assert.ok(
      traceLines.some(
        (e) =>
          e.stage === 'MCP_TOOL_COMMITTED' &&
          e.proposal_id === dSpi.proposal_id &&
          e.reviewed_by === 'sergio.rago@citedef.gob.ar' &&
          typeof e.state_hash === 'string' &&
          e.state_hash.length === 64,
      ),
      'Debe existir asiento MCP_TOOL_COMMITTED con SHA-256',
    );
    assert.ok(
      traceLines.some((e) => e.stage === 'KILL_SWITCH_ABORTED' && e.status === 'ABORTED_BY_KILL_SWITCH'),
      'Debe existir asiento KILL_SWITCH_ABORTED en audit_trace.jsonl',
    );

    const gitignore = fs.readFileSync('.gitignore', 'utf-8');
    assert.ok(gitignore.includes('.env*'), '.gitignore debe excluir .env*');
    const pkgSources = await (await fetch(`${BASE_URL}/api/package-sources`)).json();
    assert.ok(!('.env' in pkgSources), 'El paquete exportable nunca debe incluir .env');

    console.log(
      `✓ PRUEBA 4 APROBADA (Fallback real 503->429->200 en ${gwCalls.length} llamadas + audit_trace.jsonl doble etapa + Kill-Switch + Anti-Leak)`,
    );
    console.log('DICTAMEN AUTOMATIZADO FILTRO GANDALF: 100 / 100 PUNTOS.');
  } finally {
    try {
      if (child.pid) process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
    mockGw.closeAllConnections?.();
    mockGw.close();
    if (fs.existsSync(TMP_TRACE)) fs.unlinkSync(TMP_TRACE);
  }
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
