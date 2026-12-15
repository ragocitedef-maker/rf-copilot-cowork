# PRUEBA 2 — SELECCIÓN CONTEXTUAL + CARGA DINÁMICA DE SKILL (25 pts)

## 1. Payload Emitido por la UI (Sin Copiar/Pegar)
```json
{
  "selected_ids": ["ad9761", "ad8349"],
  "current_view": "iq_constellation",
  "human_intent": "Fuga LO medida en -22.5 dBc y EVM 14.8% en 16-QAM: compensar offset DC I=-14 LSB, Q=+9 LSB manteniendo LO en -12 dBm.",
  "constraints": {
    "dc_offset_i_lsb": -14,
    "dc_offset_q_lsb": 9,
    "lo_drive_dbm": -12.0
  }
}
```

## 2. Decisión del Router de Skills (Carga Bajo Demanda)
- **Skill cargada desde disco:** `skills/iq-constellation-diag/SKILL.md` (`triggers`: `ad9761`, `ad8349`, `evm`, `fuga`, `16-qam`, `offset`)
- **Skills NO cargadas:** `spi-pll-config`, `vhdl-timing-verify`
- **Ahorro real de contexto:** `~420 tokens` (Bootstrap + Skill puntual) vs `4.850 tokens` (prompt monolítico = **~91% de ahorro**)
- **Detección multi-dominio:** Si el operador selecciona módulos de dominios distintos a la vez (ej. `["adf4360-1", "nexys2"]`), el router emite `multi_domain_warning` explicando qué skill se priorizó y dejando el resto en contexto pasivo.

## 3. Lectura Focalizada desde MCP Resources (`rf://hardware/*`)
- `rf://hardware/ad9761`: `dc_offset_i_lsb = 0`, `dc_offset_q_lsb = 0`, `iqwr_polarity = "RISING_EDGE"`
- `rf://hardware/ad8349`: `lo_drive_dbm = -12.0 dBm`, `lo_leakage_dbc = -22.5 dBc`, `evm_percent = 14.8%`
- **Veredicto:** **APROBADA** (leyó `selected_ids` reales y cargó únicamente la `SKILL.md` exacta con inyección al router Multi-Proveedor).
