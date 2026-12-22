"""Kiểm thử cấu trúc đồ thị workflow Vita Dream và hồi quy âm tính bản v1."""

from __future__ import annotations

from pathlib import Path

from scripts.romand_qc import validate_workflow_file


def _error_pairs(report: dict[str, object]) -> set[tuple[str, str]]:
    """Rút tập cặp (mã lỗi, node_id) từ báo cáo kiểm định workflow."""
    errors = report["errors"]
    return {(str(err["code"]), str(err["node_id"])) for err in errors}  # type: ignore[union-attr]


def test_romand_v2_workflow_passes_clean(playbook_root: Path) -> None:
    """Workflow rom&nd v2 phải PASS tuyệt đối: 0 error, 0 warning, 26 node, 36 edge (sau khi chuẩn hóa luật Vita Dream)."""
    wf_path = playbook_root / "assets" / "romand" / "romand-tjlt-workflow.json"
    report = validate_workflow_file(wf_path)
    stats = report["stats"]

    assert report["status"] == "PASS"
    assert report["version_kind"] == "pam.workflow.v1"
    assert stats["node_count"] == 26
    assert stats["edge_count"] == 36
    assert stats["if_count"] == 2
    assert stats["foreach_count"] == 2
    assert stats["error_count"] == 0
    assert stats["warning_count"] == 0
    assert report["errors"] == []
    assert report["warnings"] == []


def test_sola_lab_master_dag_negative_regression(playbook_root: Path) -> None:
    """Bản legacy.draft gốc phải bị bắt đủ 5 nhóm lỗi kỹ thuật cốt lõi."""
    wf_path = playbook_root / "assets" / "sola-lab-master-dag.json"
    report = validate_workflow_file(wf_path)
    error_codes = set(report["stats"]["error_by_code"].keys())
    pairs = _error_pairs(report)

    assert report["status"] == "FAIL"
    assert report["version_kind"] == "legacy.draft"
    expected_codes = {
        "IF_MISSING_ELSE",
        "GATE_BYPASS",
        "REFS_EDGE_MISMATCH",
        "EMPTY_FOREACH",
        "PROMPT_CONFIG_CONFLICT",
    }
    assert expected_codes.issubset(error_codes)
    assert ("GATE_BYPASS", "speech-1") in pairs


def test_sola_lab_revised_draft_negative_regression(playbook_root: Path) -> None:
    """Bản revised pam.workflow.v1 phải bị bắt lỗi lách cổng và đổi tỉ lệ thừa."""
    wf_path = playbook_root / "assets" / "sola-lab-revised-draft.json"
    report = validate_workflow_file(wf_path)
    error_codes = set(report["stats"]["error_by_code"].keys())
    pairs = _error_pairs(report)

    assert report["status"] == "FAIL"
    assert report["version_kind"] == "pam.workflow.v1"
    expected_codes = {
        "IF_MISSING_ELSE",
        "GATE_BYPASS",
        "REFS_EDGE_MISMATCH",
        "REDUNDANT_ASPECT_CONVERSION",
    }
    assert expected_codes.issubset(error_codes)
    assert ("GATE_BYPASS", "speech-1") in pairs
    assert ("REDUNDANT_ASPECT_CONVERSION", "safezone-bofu") in pairs
