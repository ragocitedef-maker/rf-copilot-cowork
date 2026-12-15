# PRUEBA 1 — CERTIFICACIÓN ZERO BLIND BUTTONS (30 pts · Eliminatoria)

**Proyecto:** RF-CoPilot (Laboratorio de Comunicaciones y Telemetría de CITEDEF)  
**Hardware:** Digilent Nexys 2 (Spartan-3E) + AD9761 + ADF4360-1 + AD8349  

## Auditoría de Botones / Acciones Migrados desde Entrega 1

| Acción UI | Entrega 1 (Botón Ciego ELIMINADO) | Entrega 2 (Co-Work ACTIVO) | Con MCP Apagado (`MCP_ENABLED=false`) |
| :--- | :--- | :--- | :--- |
| Sintonizar PLL `ADF4360-1` (2450 MHz) | Cálculo aislado / botón sin agente | `POST /api/cowork/intent` (`/cowork/intent`) -> Skill `spi-pll-config` -> `calc_and_stage_adf4360_spi` -> Freno HITL | **Bloqueado (`HTTP 503 MCP_SERVER_OFFLINE`)** |
| Calibrar Offset DC I/Q (`AD9761` / `AD8349`) | Ajuste directo sin validación física cruzada | `POST /api/cowork/intent` -> Skill `iq-constellation-diag` -> `diagnose_and_stage_iq_cal` -> Freno HITL | **Bloqueado (`HTTP 503 MCP_SERVER_OFFLINE`)** |
| Modificar Divisor Clocking VHDL (`Nexys 2`) | Simulador local / script UCF independiente | `POST /api/cowork/intent` -> Skill `vhdl-timing-verify` -> `verify_and_stage_vhdl_clocking` -> Freno HITL | **Bloqueado (`HTTP 503 MCP_SERVER_OFFLINE`)** |
| Restaurar Banco Base de Laboratorio | Reset directo de variables de sesión | `POST /api/mcp/reset` supervisado por estado MCP | **Bloqueado (`HTTP 503 MCP_SERVER_OFFLINE`)** |

## Evidencia de Apagado (`MCP_ENABLED=false`)

- **Estado previo en MCP Resource (`rf://hardware/adf4360-1`):** `f_lo_mhz = 2400.0`, `n_latch_hex = "0x025802"`
- **Toggle ejecutado:** `POST /api/mcp/toggle {"enabled": false}`
- **Envío UI -> `POST /api/cowork/intent` (o `/cowork/intent`):**  
  `{"selected_ids": ["adf4360-1"], "current_view": "spi_synthesizer", "human_intent": "Sintonizar 2450 MHz", "constraints": {"f_lo_target_mhz": 2450.0}}`
- **Respuesta obtenida:**  
  `HTTP 503 Service Unavailable`  
  `{"error": "MCP_SERVER_OFFLINE", "mutation_blocked": true, "message": "Bloqueo Prueba 1 (Zero Blind Buttons): MCP_ENABLED=false. Ninguna mutación ni invocación de hardware puede completarse sin el servidor FastMCP y el agente."}`
- **Estado posterior en `rf://hardware/adf4360-1`:** `f_lo_mhz = 2400.0`, `n_latch_hex = "0x025802"` (0 mutaciones). **Veredicto: APROBADA.**
