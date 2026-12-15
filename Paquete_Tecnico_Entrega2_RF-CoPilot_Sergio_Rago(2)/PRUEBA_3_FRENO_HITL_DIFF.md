# PRUEBA 3 — FRENO HITL CON DIFF EXACTO ANTES DE MUTAR (25 pts · Eliminatoria)

## Fase 1 — Pausa Obligatoria (`interrupt()`) sin Mutar Hardware
**Entrada (`POST /api/cowork/intent` o `/cowork/intent`):**
```json
{
  "selected_ids": ["adf4360-1"],
  "current_view": "spi_synthesizer",
  "human_intent": "Sintonizar ADF4360-1 a 2450.0 MHz con f_REF=10 MHz y PFD=250 kHz",
  "constraints": { "f_ref_mhz": 10.0, "f_lo_target_mhz": 2450.0, "pfd_spacing_khz": 250.0, "prescaler_p": "16/17" }
}
```
**Respuesta intermedia (`AWAITING_HUMAN_APPROVAL` / `HITL_INTERRUPT_WAIT`):**
```json
{
  "ui_component": "HITL_DIFF_CARD",
  "status": "HITL_INTERRUPT_WAIT",
  "proposal_id": "chk_e7ade3a071",
  "hardware_mutated": false,
  "diff_rows": [
    { "campo": "f_lo_mhz", "valor_actual": "2400 MHz", "valor_propuesto": "2450 MHz" },
    { "campo": "b_counter", "valor_actual": "600", "valor_propuesto": "612" },
    { "campo": "a_counter", "valor_actual": "0", "valor_propuesto": "8" },
    { "campo": "n_latch_hex", "valor_actual": "0x025802", "valor_propuesto": "0x026422" }
  ],
  "json_patch": [
    { "op": "replace", "path": "/f_lo_mhz", "value": 2450 },
    { "op": "replace", "path": "/b_counter", "value": 612 },
    { "op": "replace", "path": "/a_counter", "value": 8 },
    { "op": "replace", "path": "/n_latch_hex", "value": "0x026422" }
  ]
}
```
-> **Verificación intermedia (`GET /api/mcp/resources`):** `rf://hardware/adf4360-1.f_lo_mhz == 2400.0` (`0` mutaciones antes de aprobar).

## Fase 2 — Confirmación Explícita / Rechazo / Guardrail Físico
- **Caso Aprobado (`POST /api/cowork/hitl/resolve` o `/cowork/approve`):**  
  Entrada: `{"checkpoint_id": "chk_e7ade3a071", "decision": "APPROVE", "operator_id": "sergio.rago@citedef.gob.ar"}`  
  Salida: `status = "COMMITTED"`, `hardware_mutated = true`, aplicando el JSON Patch RFC 6902 minimal (`f_lo_mhz = 2450.0`, `n_latch_hex = "0x026422"`).
- **Caso Negativo (Rechazo Humano):**  
  Con `decision = "REJECT"` (`approved = false`) devuelve `CANCELLED_BY_HUMAN` / `REJECTED_BY_HUMAN` y el hardware permanece en `2400.0 MHz`.
- **Guardrail Físico Bloqueante:**  
  Con `f_pfd_mhz = 10.0` (`> 8 MHz` máximo de hoja de datos ADF4360-1) o `lo_drive_dbm = -5.0` (`> -10 dBm` en AD8349), retorna `HTTP 422 SAFETY_GUARD_BLOCKED` y registra `BLOCKED_BY_GUARD`.
- **Veredicto:** **APROBADA.**
