---
name: iq-constellation-diag
version: 2.0.0
target_components: ["ad9761", "ad8349"]
triggers: ["ad9761", "ad8349", "iq", "constelacion", "evm", "fuga", "portadora", "16-qam", "qpsk", "cuadratura", "offset"]
allowed_mcp_resources: ["rf://hardware/ad9761", "rf://hardware/ad8349", "rf://audit/trace"]
allowed_mcp_tools: ["diagnose_and_stage_iq_cal"]
requires_hitl: true
---

# SKILL: Calibración I/Q y Diagnóstico de Constelaciones (AD9761 + AD8349)

## Cuándo se carga esta Skill
Se carga bajo demanda cuando el operador selecciona `ad9761` o `ad8349`, o reporta métricas de constelación (`EVM%`, fuga de portadora LO en `dBc`, desbalance de ganancia o error de fase en cuadratura).

## Reglas Físicas y de Seguridad Obligatorias
1. **Separación digital vs. analógica:** Diferenciar claramente errores de sincronismo/polaridad en `IQWR/IQRESET` (que intercambian canales I y Q en el DAC `AD9761`) de errores de cuadratura en grados o fuga LO (causados por offset DC residual o desbalance analógico en el modulador `AD8349`).
2. **Protección de etapa RF:** Prohibido proponer niveles de entrada superiores a `-10 dBm` en el puerto LO/basebanda del `AD8349` sin atenuación verificada.
3. **Límite de compensación DC digital:** La corrección de offset en el bus de 10 bits del `AD9761` debe acotarse al rango seguro `[-64, +64] LSB` para evitar recorte de picos en `16-QAM`.

## Criterio de Validación Pre-HITL
- Diagnóstico respaldado por métricas ingresadas (`evm_percent`, `lo_leakage_dbc`, `quadrature_phase_err_deg`).
- Si faltan mediciones de sonda física tras 3 iteraciones, activar `Hard Stop` sin inventar parámetros.
- Presentar Diff exacto sobre `rf://hardware/ad9761` y/o `rf://hardware/ad8349`.
