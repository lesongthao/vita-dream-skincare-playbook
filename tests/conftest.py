"""Cấu hình dùng chung cho bộ kiểm thử pytest của `romand_qc`."""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

import pytest

PLAYBOOK_ROOT: Path = Path(__file__).resolve().parents[1]
if str(PLAYBOOK_ROOT) not in sys.path:
    sys.path.insert(0, str(PLAYBOOK_ROOT))


@pytest.fixture(scope="session")
def playbook_root() -> Path:
    """Trả về đường dẫn thư mục gốc `day1-skincare-playbook`."""
    return PLAYBOOK_ROOT


@pytest.fixture(scope="session")
def compliance_rules(playbook_root: Path) -> list[dict[str, Any]]:
    """Nạp danh sách quy tắc tiền kiểm từ `data/romand/compliance_rules.json`."""
    from scripts.romand_qc import load_compliance_rules

    return load_compliance_rules(playbook_root / "data" / "romand" / "compliance_rules.json")


@pytest.fixture(scope="session")
def creative_slots_payload(playbook_root: Path) -> dict[str, Any]:
    """Nạp dữ liệu 36 slot sáng tạo và kịch bản VO."""
    path = playbook_root / "data" / "romand" / "creative_slots.json"
    return json.loads(path.read_text(encoding="utf-8"))


@pytest.fixture(scope="session")
def sku_truth_pack(playbook_root: Path) -> dict[str, Any]:
    """Nạp hồ sơ sự thật sản phẩm `sku_truth_pack.json`."""
    path = playbook_root / "data" / "romand" / "sku_truth_pack.json"
    return json.loads(path.read_text(encoding="utf-8"))
