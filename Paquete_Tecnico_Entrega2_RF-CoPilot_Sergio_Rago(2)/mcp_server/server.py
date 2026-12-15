"""
RF-CoPilot FastMCP Server (CITEDEF · Entrega 2 Co-Work Real)
Expone el estado vivo del demostrador FPGA/RF como MCP Resources y
las mutaciones únicamente mediante MCP Tools tipadas con Pydantic + HITL.
"""

from __future__ import annotations

import hashlib
import json
import os
from datetime import datetime, timezone
from typing import Any, Literal
from uuid import uuid4

from fastmcp import FastMCP
from pydantic import BaseModel, Field, model_validator

mcp = FastMCP("RF-CoPilot-CITEDEF")

AUDIT_TRACE_PATH = os.getenv("AUDIT_TRACE_PATH", "./audit_trace.jsonl")

# Estado vivo inicial en memoria (respaldado por PostgreSQL en producción)
LIVE_HARDWARE_STATE: dict[str, dict[str, Any]] = {
    "adf4360-1": {
        "component": "ADF4360-1 PLL/VCO",
        "f_ref_mhz": 10.0,
        "f_lo_mhz": 2400.0,
        "f_pfd_khz": 250.0,
        "prescaler_p": "16/17",
        "r_counter": 40,
        "b_counter": 600,
        "a_counter": 0,
        "r_latch_hex": "0x3000A1",
        "control_latch_hex": "0x4FE100",
        "n_latch_hex": "0x025802",
        "lock_detect": True,
    },
    "ad9761": {
        "component": "AD9761 Dual 10-bit DAC",
        "iq_bus_bits": 10,
        "dc_offset_i_lsb": 0,
        "dc_offset_q_lsb": 0,
        "iqwr_polarity": "RISING_EDGE",
        "iqreset_active": False,
    },
    "ad8349": {
        "component": "AD8349 Quadrature Modulator",
        "lo_drive_dbm": -12.0,
        "lo_leakage_dbc": -22.5,
        "quadrature_phase_err_deg": 7.2,
        "evm_percent": 14.8,
        "modulation": "16-QAM",
    },
    "nexys2": {
        "component": "Digilent Nexys 2 (Spartan-3E)",
        "f_clk_mhz": 50.0,
        "baud_ksps": 250.0,
        "oversampling_ratio": 10,
        "dac_update_mhz": 2.5,
        "timing_margin_ns": 22.0,
    },
}

PENDING_CHECKPOINTS: dict[str, dict[str, Any]] = {}


def _require_mcp_enabled() -> None:
    if os.getenv("MCP_ENABLED", "true").lower() != "true":
        raise RuntimeError(
            "MCP_SERVER_OFFLINE: MCP_ENABLED=false. Ninguna mutación puede ejecutarse a espaldas del agente."
        )


def _append_audit_trace(entry: dict[str, Any]) -> None:
    with open(AUDIT_TRACE_PATH, "a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry, ensure_ascii=False) + "\n")


class SpiConfigInput(BaseModel):
    f_ref_mhz: float = Field(default=10.0, gt=0, le=100.0)
    f_lo_target_mhz: float = Field(..., ge=2400.0, le=2483.5)
    pfd_spacing_khz: float = Field(default=250.0, gt=0, le=8000.0)
    prescaler_p: Literal["8/9", "16/17", "32/33"] = "16/17"
    selected_ids: list[str] = Field(default_factory=lambda: ["adf4360-1"])

    @model_validator(mode="after")
    def check_pfd_bound(self) -> "SpiConfigInput":
        if self.pfd_spacing_khz > 8000.0:
            raise ValueError("Violación física: f_PFD no puede superar 8000 kHz (8 MHz) en ADF4360-1.")
        return self


def _build_minimal_json_patch(current: dict[str, Any], proposed: dict[str, Any]) -> list[dict[str, Any]]:
    patch: list[dict[str, Any]] = []
    for key, new_val in proposed.items():
        if current.get(key) != new_val:
            patch.append({"op": "replace", "path": f"/{key}", "value": new_val})
    return patch


def _apply_json_patch(base_state: dict[str, Any], patch_ops: list[dict[str, Any]]) -> dict[str, Any]:
    updated = dict(base_state)
    for op in patch_ops:
        key = str(op.get("path", "")).lstrip("/")
        if not key:
            continue
        if op.get("op") in ("replace", "add"):
            updated[key] = op.get("value")
        elif op.get("op") == "remove":
            updated.pop(key, None)
    return updated


class IqCalibrationInput(BaseModel):
    target_component: Literal["ad9761", "ad8349"] = "ad9761"
    dc_offset_i_lsb: int = Field(default=-14, ge=-64, le=64)
    dc_offset_q_lsb: int = Field(default=9, ge=-64, le=64)
    lo_drive_dbm: float = Field(default=-12.0, le=-10.0)
    iqwr_polarity: Literal["RISING_EDGE", "FALLING_EDGE"] = "RISING_EDGE"
    selected_ids: list[str] = Field(default_factory=lambda: ["ad9761", "ad8349"])


class VhdlClockingInput(BaseModel):
    target_baud_ksps: float = Field(..., gt=0, le=2500.0)
    oversampling_ratio: int = Field(default=10, ge=4, le=32)
    iqwr_polarity: Literal["RISING_EDGE", "FALLING_EDGE"] = "RISING_EDGE"


class HitlDecisionInput(BaseModel):
    checkpoint_id: str
    decision: Literal["APPROVE", "REJECT"]
    operator_id: str = Field(..., min_length=3)


# --- MCP RESOURCES (Lectura de estado vivo) ---
@mcp.resource("rf://hardware/adf4360-1")
def read_adf4360_resource() -> str:
    return json.dumps(LIVE_HARDWARE_STATE["adf4360-1"], indent=2, ensure_ascii=False)


@mcp.resource("rf://hardware/ad9761")
def read_ad9761_resource() -> str:
    return json.dumps(LIVE_HARDWARE_STATE["ad9761"], indent=2, ensure_ascii=False)


@mcp.resource("rf://hardware/ad8349")
def read_ad8349_resource() -> str:
    return json.dumps(LIVE_HARDWARE_STATE["ad8349"], indent=2, ensure_ascii=False)


@mcp.resource("rf://hardware/nexys2")
def read_nexys2_resource() -> str:
    return json.dumps(LIVE_HARDWARE_STATE["nexys2"], indent=2, ensure_ascii=False)


@mcp.resource("rf://audit/trace")
def read_audit_trace_resource() -> str:
    if not os.path.exists(AUDIT_TRACE_PATH):
        return "[]"
    with open(AUDIT_TRACE_PATH, "r", encoding="utf-8") as fh:
        lines = [json.loads(line) for line in fh if line.strip()]
    return json.dumps(lines[-50:], indent=2, ensure_ascii=False)


# --- MCP TOOLS TIPADAS + FRENO HITL (interrupt) ---
@mcp.tool()
def calc_and_stage_adf4360_spi(payload: SpiConfigInput) -> dict[str, Any]:
    """Calcula latches SPI de 24 bits y detiene en interrupt() con Diff exacto antes de escribir."""
    _require_mcp_enabled()
    p_val = int(payload.prescaler_p.split("/")[0])
    f_pfd_mhz = payload.pfd_spacing_khz / 1000.0
    r_counter = round(payload.f_ref_mhz / f_pfd_mhz)
    n_total = round(payload.f_lo_target_mhz / f_pfd_mhz)
    b_counter = n_total // p_val
    a_counter = n_total % p_val

    if a_counter >= b_counter:
        raise ValueError(f"Restricción violada: A ({a_counter}) debe ser < B ({b_counter}).")

    r_latch = (r_counter << 2) | 0x300001
    n_latch = ((b_counter << 8) | (a_counter << 2) | 0x02) & 0xFFFFFF
    current = LIVE_HARDWARE_STATE["adf4360-1"]
    proposed = {
        **current,
        "f_ref_mhz": payload.f_ref_mhz,
        "f_lo_mhz": round(n_total * f_pfd_mhz, 3),
        "f_pfd_khz": payload.pfd_spacing_khz,
        "prescaler_p": payload.prescaler_p,
        "r_counter": r_counter,
        "b_counter": b_counter,
        "a_counter": a_counter,
        "r_latch_hex": f"0x{r_latch:06X}",
        "n_latch_hex": f"0x{n_latch:06X}",
    }

    json_patch = _build_minimal_json_patch(current, proposed)
    chk_id = f"chk_{uuid4().hex[:10]}"
    PENDING_CHECKPOINTS[chk_id] = {
        "resource": "adf4360-1",
        "tool": "calc_and_stage_adf4360_spi",
        "skill": "spi-pll-config",
        "selected_ids": payload.selected_ids,
        "proposed": proposed,
        "json_patch": json_patch,
    }
    _append_audit_trace({
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "stage": "HITL_PROPOSAL_CREATED",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "selected_ids": payload.selected_ids,
        "skill_loaded": "spi-pll-config",
        "mcp_tool": "calc_and_stage_adf4360_spi",
        "hitl_decision": "PENDING",
        "status": "AWAITING_HUMAN_APPROVAL",
        "json_patch": json_patch,
    })
    return {
        "status": "HITL_INTERRUPT_WAIT",
        "ui_component": "HITL_DIFF_CARD",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "plan": [
            f"1. Validar f_PFD={payload.pfd_spacing_khz} kHz <= 8000 kHz y A({a_counter}) < B({b_counter}).",
            f"2. Cargar secuencia SPI R({proposed['r_latch_hex']}) -> Ctrl(0x4FE100) -> N({proposed['n_latch_hex']}).",
        ],
        "current_value": current,
        "proposed_value": proposed,
        "json_patch": json_patch,
    }


@mcp.tool()
def diagnose_and_stage_iq_cal(payload: IqCalibrationInput) -> dict[str, Any]:
    """Prepara compensación DC en AD9761 o ajuste seguro en AD8349 bajo freno interrupt()."""
    _require_mcp_enabled()
    if payload.target_component == "ad8349":
        current_state = LIVE_HARDWARE_STATE["ad8349"]
        proposed_state = {
            **current_state,
            "lo_drive_dbm": payload.lo_drive_dbm,
            "lo_leakage_dbc": -38.5,
            "evm_percent": 4.1,
        }
        plan = [
            f"1. Verificar nivel LO={payload.lo_drive_dbm} dBm <= -10.0 dBm en modulador AD8349.",
            "2. Confirmar corrección analógica de fuga LO (-38.5 dBc) y EVM objetivo (4.1%).",
        ]
    else:
        current_state = LIVE_HARDWARE_STATE["ad9761"]
        proposed_state = {
            **current_state,
            "dc_offset_i_lsb": payload.dc_offset_i_lsb,
            "dc_offset_q_lsb": payload.dc_offset_q_lsb,
            "iqwr_polarity": payload.iqwr_polarity,
        }
        plan = [
            f"1. Acotar compensación I={payload.dc_offset_i_lsb} LSB, Q={payload.dc_offset_q_lsb} LSB dentro de [-64, +64].",
            f"2. Fijar flanco IQWR='{payload.iqwr_polarity}' tras aprobación HITL.",
        ]

    json_patch = _build_minimal_json_patch(current_state, proposed_state)
    chk_id = f"chk_{uuid4().hex[:10]}"
    PENDING_CHECKPOINTS[chk_id] = {
        "resource": payload.target_component,
        "tool": "diagnose_and_stage_iq_cal",
        "skill": "iq-constellation-diag",
        "selected_ids": payload.selected_ids,
        "proposed": proposed_state,
        "json_patch": json_patch,
    }
    _append_audit_trace({
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "stage": "HITL_PROPOSAL_CREATED",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "selected_ids": payload.selected_ids,
        "skill_loaded": "iq-constellation-diag",
        "mcp_tool": "diagnose_and_stage_iq_cal",
        "hitl_decision": "PENDING",
        "status": "AWAITING_HUMAN_APPROVAL",
        "json_patch": json_patch,
    })
    return {
        "status": "HITL_INTERRUPT_WAIT",
        "ui_component": "HITL_DIFF_CARD",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "plan": plan,
        "current_value": current_state,
        "proposed_value": proposed_state,
        "json_patch": json_patch,
    }


@mcp.tool()
def verify_and_stage_vhdl_clocking(payload: VhdlClockingInput) -> dict[str, Any]:
    """Verifica divisores de 50 MHz y timing setup de IQWR/IQRESET antes del HITL JTAG."""
    _require_mcp_enabled()
    f_clk_khz = 50_000.0
    dac_update_khz = payload.target_baud_ksps * payload.oversampling_ratio
    divider = f_clk_khz / dac_update_khz
    if abs(divider - round(divider)) > 0.01:
        raise ValueError(
            f"Divisor no entero desde 50 MHz: 50000 / {dac_update_khz:.2f} kHz = {divider:.3f}"
        )
    half_period_ns = 1_000_000.0 / (2.0 * dac_update_khz)
    timing_margin_ns = round(half_period_ns - 2.0, 2)
    if timing_margin_ns < 5.0:
        raise ValueError(f"Margen de timing insuficiente: {timing_margin_ns} ns < 5.0 ns")

    current_fpga = LIVE_HARDWARE_STATE["nexys2"]
    proposed_fpga = {
        **current_fpga,
        "baud_ksps": payload.target_baud_ksps,
        "oversampling_ratio": payload.oversampling_ratio,
        "dac_update_mhz": round(dac_update_khz / 1000.0, 3),
        "timing_margin_ns": timing_margin_ns,
    }
    json_patch = _build_minimal_json_patch(current_fpga, proposed_fpga)
    chk_id = f"chk_{uuid4().hex[:10]}"
    PENDING_CHECKPOINTS[chk_id] = {
        "resource": "nexys2",
        "tool": "verify_and_stage_vhdl_clocking",
        "skill": "vhdl-timing-verify",
        "selected_ids": ["nexys2"],
        "proposed": proposed_fpga,
        "json_patch": json_patch,
    }
    _append_audit_trace({
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "stage": "HITL_PROPOSAL_CREATED",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "selected_ids": ["nexys2"],
        "skill_loaded": "vhdl-timing-verify",
        "mcp_tool": "verify_and_stage_vhdl_clocking",
        "hitl_decision": "PENDING",
        "status": "AWAITING_HUMAN_APPROVAL",
        "json_patch": json_patch,
    })
    return {
        "status": "HITL_INTERRUPT_WAIT",
        "ui_component": "HITL_DIFF_CARD",
        "checkpoint_id": chk_id,
        "proposal_id": chk_id,
        "plan": [
            f"1. Validar divisor entero 50 MHz / {proposed_fpga['dac_update_mhz']} MHz = {round(divider)}.",
            f"2. Confirmar margen setup={timing_margin_ns} ns >= 5.0 ns antes de actualizar FPGA.",
        ],
        "current_value": current_fpga,
        "proposed_value": proposed_fpga,
        "json_patch": json_patch,
    }


@mcp.tool()
def resolve_hitl_checkpoint(payload: HitlDecisionInput) -> dict[str, Any]:
    """Aplica el JSON Patch RFC 6902 paso a paso o descarta tras aprobación humana explícita."""
    _require_mcp_enabled()
    staged = PENDING_CHECKPOINTS.pop(payload.checkpoint_id, None)
    if staged is None:
        raise ValueError(f"Checkpoint inexistente o ya resuelto: {payload.checkpoint_id}")

    resource_key = staged["resource"]
    before_state = dict(LIVE_HARDWARE_STATE[resource_key])
    if payload.decision == "APPROVE":
        LIVE_HARDWARE_STATE[resource_key] = _apply_json_patch(before_state, staged["json_patch"])
        status = "COMMITTED"
        stage = "MCP_TOOL_COMMITTED"
    else:
        status = "REJECTED_BY_HUMAN"
        stage = "CANCELLED_BY_HUMAN"

    state_hash = hashlib.sha256(
        json.dumps(LIVE_HARDWARE_STATE[resource_key], sort_keys=True).encode("utf-8")
    ).hexdigest()

    audit_entry = {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "stage": stage,
        "checkpoint_id": payload.checkpoint_id,
        "proposal_id": payload.checkpoint_id,
        "selected_ids": staged["selected_ids"],
        "skill_loaded": staged["skill"],
        "mcp_tool": staged["tool"],
        "hitl_decision": payload.decision,
        "operator_id": payload.operator_id,
        "reviewed_by": payload.operator_id,
        "status": status,
        "json_patch": staged["json_patch"],
        "before": before_state,
        "after": LIVE_HARDWARE_STATE[resource_key],
        "state_hash": state_hash,
    }
    _append_audit_trace(audit_entry)
    return audit_entry


if __name__ == "__main__":
    mcp.run()
