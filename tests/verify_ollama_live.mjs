/**
 * Verificación en vivo contra Ollama local (localhost:11434) a $0 USD.
 * Uso local (en la PC/notebook de Sergio con Ollama encendido):
 *   1. ollama serve
 *   2. ollama pull qwen2.5:3b
 *   3. npm run test:ollama
 *   (Opcional: agregar --record para guardar la corrida real en audit_trace.jsonl)
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const RECORD_TO_AUDIT = process.argv.includes('--record');
const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1';
const OLLAMA_ROOT_URL = OLLAMA_BASE_URL.replace(/\/v1\/?$/, '');
const TRACE_PATH = RECORD_TO_AUDIT
  ? path.resolve(process.cwd(), 'audit_trace.jsonl')
  : path.join(os.tmpdir(), `rf_copilot_ollama_live_${Date.now()}.jsonl`);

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
  throw new Error('Timeout esperando servidor Express local');
}

async function main() {
  console.log(`1) Verificando daemon Ollama vivo en ${OLLAMA_ROOT_URL}/api/tags ...`);
  let tagsJson;
  try {
    const r = await fetch(`${OLLAMA_ROOT_URL}/api/tags`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) {
      throw new Error(`HTTP ${r.status}`);
    }
    tagsJson = await r.json();
  } catch (err) {
    console.error(
      `\n[ERROR] No se detectó Ollama respondiendo en ${OLLAMA_ROOT_URL}.\n` +
        'Ejecutá primero en tu PC:\n' +
        '  ollama serve\n' +
        '  ollama pull qwen2.5:3b\n' +
        `Detalle: ${err instanceof Error ? err.message : String(err)}\n`,
    );
    process.exit(1);
  }

  const installedModels = (tagsJson.models || []).map((m) => m.name).filter(Boolean);
  assert.ok(
    installedModels.length > 0,
    'Ollama está encendido pero no tiene modelos descargados. Ejecutá: ollama pull qwen2.5:3b',
  );
  console.log(`   OK · Modelos locales detectados: ${installedModels.join(', ')}`);

  const appPort = await getFreePort();
  const BASE_URL = `http://127.0.0.1:${appPort}`;
  const child = spawn('npx', ['tsx', 'server.ts'], {
    cwd: process.cwd(),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(appPort),
      AUDIT_TRACE_PATH: TRACE_PATH,
      LLM_PROVIDER: 'ollama',
      FALLBACK_CHAIN: 'ollama',
      OLLAMA_AUTO_PROBE: 'true',
      OLLAMA_BASE_URL,
      OLLAMA_TIMEOUT_MS: process.env.OLLAMA_TIMEOUT_MS || '85000',
      AGENT_EXECUTION_TIMEOUT_MS: process.env.AGENT_EXECUTION_TIMEOUT_MS || '90000',
    },
  });

  try {
    await waitForServer(BASE_URL);

    console.log('2) Ejecutando POST /cowork/intent contra Ollama local ($0 USD) ...');
    const rIntent = await fetch(`${BASE_URL}/cowork/intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        selected_ids: ['adf4360-1'],
        current_view: 'spi_synthesizer',
        human_intent: 'Sintonizar oscilador local en 2450.0 MHz con PFD 250 kHz',
        constraints: {
          f_ref_mhz: 10.0,
          f_lo_target_mhz: 2450.0,
          pfd_spacing_khz: 250.0,
          prescaler_p: '16/17',
        },
      }),
    });
    const dIntent = await rIntent.json();
    assert.equal(rIntent.status, 200, `Esperado HTTP 200, recibido ${rIntent.status}`);
    assert.ok(
      dIntent.provider_used.startsWith('ollama/'),
      `Se esperaba inferencia viva con ollama/, recibido: ${dIntent.provider_used} | intentos: ${JSON.stringify(dIntent.fallback_attempts)}`,
    );
    assert.ok(
      dIntent.fallback_attempts.some((a) => a.provider === 'ollama' && a.status === 'ok_http_200'),
      'Debe registrar ok_http_200 para ollama en fallback_attempts',
    );
    assert.equal(dIntent.token_comparison?.ollama_local_cost_usd, 0);
    assert.equal(dIntent.hardware_mutated, false);

    console.log(`   OK · Proveedor vivo: ${dIntent.provider_used} (latencia ${dIntent.latency_ms} ms)`);
    console.log(
      `   OK · Ahorro empírico: ${dIntent.token_comparison.tokens_saved} tokens (${dIntent.token_comparison.savings_pct}%) · Costo Ollama=$0 USD vs ~$${dIntent.token_comparison.estimated_usd_saved_per_turn} USD/turno ahorrados`,
    );
    console.log('\n3) Traza Cruda ReAct Verbatim (Sección 3.2):');
    console.log(dIntent.react_trace);

    if (RECORD_TO_AUDIT) {
      console.log(`\n4) Asiento real guardado en ${TRACE_PATH}. Ya podés commitearlo a GitHub.`);
    } else if (fs.existsSync(TRACE_PATH)) {
      fs.unlinkSync(TRACE_PATH);
    }

    console.log('\nVERIFICACIÓN OLLAMA LOCAL EN VIVO: APROBADA ($0 USD).');
  } finally {
    try {
      if (child.pid) process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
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
