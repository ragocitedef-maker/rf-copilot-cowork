"""
Suite de pruebas unitarias e integracion para FastMCP (mcp_server/server.py).
Compatible con pytest y con python3 -m unittest.

Ejecucion recomendada:
  pytest -v tests/test_mcp_server.py
Alternativa sin pytest:
  python3 -m unittest -v tests/test_mcp_server.py
"""

from __future__ import annotations

import copy
import json
import os
import sys
import tempfile
import types
import unittest
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

# Permitir importar mcp_server/server.py aun si el paquete fastmcp no esta instalado en CI minimo
if "fastmcp" not in sys.modules:
    fake_fastmcp = types.ModuleType("fastmcp")

    class _DummyFastMCP:
        def __init__(self, name: str) -> None:
            self.name = name

        def resource(self, _uri: str):
            def decorator(fn):
                return fn
            return decorator

        def tool(self):
            def decorator(fn):
                return fn
            return decorator

        def run(self) -> None:
            return None

    fake_fastmcp.FastMCP = _DummyFastMCP
    sys.modules["fastmcp"] = fake_fastmcp

# Proveer stub minimo solo si pydantic tampoco esta disponible en el entorno local
HAS_REAL_PYDANTIC = True
if "pydantic" not in sys.modules:
    try:
        import pydantic  # noqa: F401
    except ModuleNotFoundError:
        HAS_REAL_PYDANTIC = False
        fake_pydantic = types.ModuleType("pydantic")

        class _BaseModel:
            def __init__(self, **kwargs):
                cls = type(self)
                for key, val in cls.__dict__.items():
                    if not key.startswith("_") and not callable(val) and not isinstance(val, (classmethod, staticmethod, property)):
                        setattr(self, key, copy.deepcopy(val))
                for key, val in kwargs.items():
                    setattr(self, key, val)

        def _Field(default=..., **kwargs):
            return None if default is ... else default

        def _model_validator(*args, **kwargs):
            def decorator(fn):
                return fn
            return decorator

        fake_pydantic.BaseModel = _BaseModel
        fake_pydantic.Field = _Field
        fake_pydantic.model_validator = _model_validator
        sys.modules["pydantic"] = fake_pydantic

from mcp_server import server as mcp_srv  # noqa: E402


class TestFastMcpTools(unittest.TestCase):
    def setUp(self) -> None:
        self._orig_state = copy.deepcopy(mcp_srv.LIVE_HARDWARE_STATE)
        self._orig_pending = copy.deepcopy(mcp_srv.PENDING_CHECKPOINTS)
        self._orig_trace = mcp_srv.AUDIT_TRACE_PATH
        self._tmp = tempfile.NamedTemporaryFile(delete=False, suffix=".jsonl")
        self._tmp.close()
        mcp_srv.AUDIT_TRACE_PATH = self._tmp.name
        mcp_srv.PENDING_CHECKPOINTS.clear()

    def tearDown(self) -> None:
        mcp_srv.LIVE_HARDWARE_STATE.clear()
        mcp_srv.LIVE_HARDWARE_STATE.update(self._orig_state)
        mcp_srv.PENDING_CHECKPOINTS.clear()
        mcp_srv.PENDING_CHECKPOINTS.update(self._orig_pending)
        mcp_srv.AUDIT_TRACE_PATH = self._orig_trace
        if os.path.exists(self._tmp.name):
            os.unlink(self._tmp.name)

    def test_resources_read_rf_hardware(self) -> None:
        adf = json.loads(mcp_srv.read_adf4360_resource())
        dac = json.loads(mcp_srv.read_ad9761_resource())
        mod = json.loads(mcp_srv.read_ad8349_resource())
        fpga = json.loads(mcp_srv.read_nexys2_resource())
        self.assertEqual(adf["f_lo_mhz"], 2400.0)
        self.assertEqual(dac["iq_bus_bits"], 10)
        self.assertEqual(mod["lo_drive_dbm"], -12.0)
        self.assertEqual(fpga["f_clk_mhz"], 50.0)

    def test_spi_stage_generates_exact_json_patch_without_mutating(self) -> None:
        payload = mcp_srv.SpiConfigInput(
            f_ref_mhz=10.0,
            f_lo_target_mhz=2450.0,
            pfd_spacing_khz=250.0,
            prescaler_p="16/17",
            selected_ids=["adf4360-1"],
        )
        with mock.patch.dict(os.environ, {"MCP_ENABLED": "true"}):
            result = mcp_srv.calc_and_stage_adf4360_spi(payload)

        self.assertEqual(result["status"], "HITL_INTERRUPT_WAIT")
        self.assertEqual(result["ui_component"], "HITL_DIFF_CARD")
        # Hardware NO debe mutar antes de aprobacion HITL
        self.assertEqual(mcp_srv.LIVE_HARDWARE_STATE["adf4360-1"]["f_lo_mhz"], 2400.0)

        patch_map = {op["path"]: op["value"] for op in result["json_patch"]}
        self.assertEqual(patch_map["/f_lo_mhz"], 2450.0)
        self.assertEqual(patch_map["/b_counter"], 612)
        self.assertEqual(patch_map["/a_counter"], 8)
        self.assertEqual(patch_map["/n_latch_hex"], "0x026422")

    def test_hitl_approve_applies_patch_and_logs_sha256(self) -> None:
        payload = mcp_srv.SpiConfigInput(
            f_ref_mhz=10.0,
            f_lo_target_mhz=2450.0,
            pfd_spacing_khz=250.0,
            prescaler_p="16/17",
        )
        with mock.patch.dict(os.environ, {"MCP_ENABLED": "true"}):
            staged = mcp_srv.calc_and_stage_adf4360_spi(payload)
            decision = mcp_srv.HitlDecisionInput(
                checkpoint_id=staged["checkpoint_id"],
                decision="APPROVE",
                operator_id="sergio.rago@citedef.gob.ar",
            )
            committed = mcp_srv.resolve_hitl_checkpoint(decision)

        self.assertEqual(committed["stage"], "MCP_TOOL_COMMITTED")
        self.assertEqual(len(committed["state_hash"]), 64)
        self.assertEqual(mcp_srv.LIVE_HARDWARE_STATE["adf4360-1"]["n_latch_hex"], "0x026422")

        trace = json.loads(mcp_srv.read_audit_trace_resource())
        self.assertEqual(len(trace), 2)
        self.assertEqual(trace[0]["stage"], "HITL_PROPOSAL_CREATED")
        self.assertEqual(trace[1]["stage"], "MCP_TOOL_COMMITTED")

    def test_hitl_reject_keeps_hardware_unchanged(self) -> None:
        payload = mcp_srv.IqCalibrationInput(
            target_component="ad9761",
            dc_offset_i_lsb=-14,
            dc_offset_q_lsb=9,
            lo_drive_dbm=-12.0,
        )
        with mock.patch.dict(os.environ, {"MCP_ENABLED": "true"}):
            staged = mcp_srv.diagnose_and_stage_iq_cal(payload)
            rejected = mcp_srv.resolve_hitl_checkpoint(
                mcp_srv.HitlDecisionInput(
                    checkpoint_id=staged["checkpoint_id"],
                    decision="REJECT",
                    operator_id="sergio.rago@citedef.gob.ar",
                )
            )
        self.assertEqual(rejected["stage"], "CANCELLED_BY_HUMAN")
        self.assertEqual(mcp_srv.LIVE_HARDWARE_STATE["ad9761"]["dc_offset_i_lsb"], 0)

    def test_vhdl_clocking_valid_and_invalid_divider(self) -> None:
        with mock.patch.dict(os.environ, {"MCP_ENABLED": "true"}):
            staged = mcp_srv.verify_and_stage_vhdl_clocking(
                mcp_srv.VhdlClockingInput(target_baud_ksps=500.0, oversampling_ratio=10)
            )
            patch_map = {op["path"]: op["value"] for op in staged["json_patch"]}
            self.assertEqual(patch_map["/dac_update_mhz"], 5.0)
            self.assertEqual(patch_map["/timing_margin_ns"], 98.0)

            with self.assertRaises(ValueError):
                mcp_srv.verify_and_stage_vhdl_clocking(
                    mcp_srv.VhdlClockingInput(target_baud_ksps=333.0, oversampling_ratio=9)
                )

    def test_mcp_disabled_blocks_mutations(self) -> None:
        payload = mcp_srv.SpiConfigInput(
            f_ref_mhz=10.0,
            f_lo_target_mhz=2450.0,
            pfd_spacing_khz=250.0,
        )
        with mock.patch.dict(os.environ, {"MCP_ENABLED": "false"}):
            with self.assertRaises(RuntimeError) as ctx:
                mcp_srv.calc_and_stage_adf4360_spi(payload)
        self.assertIn("MCP_SERVER_OFFLINE", str(ctx.exception))

    @unittest.skipUnless(HAS_REAL_PYDANTIC, "Requiere pydantic real instalado")
    def test_pydantic_rejects_unsafe_pfd_and_lo(self) -> None:
        with self.assertRaises(Exception):
            mcp_srv.SpiConfigInput(f_lo_target_mhz=2450.0, pfd_spacing_khz=10000.0)
        with self.assertRaises(Exception):
            mcp_srv.IqCalibrationInput(lo_drive_dbm=-4.0)


if __name__ == "__main__":
    unittest.main()
