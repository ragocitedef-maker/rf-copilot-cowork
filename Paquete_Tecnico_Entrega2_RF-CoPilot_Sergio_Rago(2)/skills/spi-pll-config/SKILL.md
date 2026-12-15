---
name: spi-pll-config
version: 2.0.0
target_components: ["adf4360-1"]
triggers: ["adf4360", "pll", "spi", "24-bit", "latch", "f_lo", "muxout", "lock", "pfd", "vco"]
allowed_mcp_resources: ["rf://hardware/adf4360-1", "rf://audit/trace"]
allowed_mcp_tools: ["calc_and_stage_adf4360_spi"]
requires_hitl: true
---

# SKILL: Síntesis y Verificación SPI para PLL/VCO ADF4360-1

## Cuándo se carga esta Skill
Se carga bajo demanda cuando el operador selecciona `adf4360-1` en la vista de banco RF o expresa intención sobre frecuencia de oscilador local (`f_LO`), enganche del PLL (`MUXOUT`) o cálculo de palabras SPI de 24 bits.

## Reglas Físicas y de Seguridad Obligatorias
1. **Prohibición de cálculo manual por LLM:** Nunca calcules `R_Latch`, `Control_Latch` o `N_Latch` mentalmente. Delegá toda aritmética entera a la MCP Tool tipada `calc_and_stage_adf4360_spi`.
2. **Límite estricto del detector de fase:** Validar siempre `f_PFD = f_REF / R <= 8.0 MHz`. Si el cálculo propuesto excede `8 MHz`, rechazar inmediatamente y ajustar `R`.
3. **Condición de preescaler dual:** Para `P / (P+1)` (ej. `16/17`), exigir `A < B` y `B >= 3`, verificando `N = B * P + A` y `f_LO = N * f_PFD`.
4. **Secuencia de inicialización SPI:** Garantizar orden de carga `R Latch -> Control Latch -> N Latch` con retardo de estabilización `>= 15 ms` antes de evaluar `MUXOUT`.

## Criterio de Validación Pre-HITL
Antes de emitir la interrupción `interrupt()`, verificar:
- `f_pfd_mhz <= 8.0`
- `a_counter < b_counter`
- `2400.0 <= f_lo_mhz <= 2483.5` (banda ISM autorizada de laboratorio) o rango VCO válido según datasheet Rev.D.
- Diff exacto generado contra `rf://hardware/adf4360-1`.
