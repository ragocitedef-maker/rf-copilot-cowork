---
name: vhdl-timing-verify
version: 2.0.0
target_components: ["nexys2"]
triggers: ["nexys2", "fpga", "vhdl", "spartan", "clock", "baud", "baudios", "iqwr", "iqreset", "ucf", "timing"]
allowed_mcp_resources: ["rf://hardware/nexys2", "rf://audit/trace"]
allowed_mcp_tools: ["verify_and_stage_vhdl_clocking"]
requires_hitl: true
---

# SKILL: Verificación de Clocking VHDL y Sincronismo Multiplexado (Nexys 2 Spartan-3E)

## Cuándo se carga esta Skill
Se carga bajo demanda cuando el operador selecciona `nexys2` o solicita recalcular divisores de tasa de baudios, sobremuestreo (OSR) o márgenes de setup/hold de las señales `IQWR/IQRESET` sobre el reloj maestro de `50 MHz`.

## Reglas Físicas y de Seguridad Obligatorias
1. **Reloj base inmutable:** La placa Digilent Nexys 2 opera con oscilador maestro fijo de `50.0 MHz`.
2. **División entera exacta:** Validar que `f_dac_update = target_baud_ksps * osr` sea un submúltiplo entero o DCM válido de `50 MHz`, con margen de setup `>= 2.0 ns` para el bus de 10 bits del `AD9761`.
3. **Compuerta JTAG:** Ninguna actualización de divisor o polaridad de flanco `IQWR` se aplica al hardware sin aprobación humana explícita en el checkpoint HITL.

## Criterio de Validación Pre-HITL
- `timing_margin_ns >= 5.0`
- `iqwr_setup_ns >= 2.0`
- Diff exacto generado sobre `rf://hardware/nexys2`.
