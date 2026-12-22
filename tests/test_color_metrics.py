"""Kiểm thử đơn vị cho mô-đun đo màu xác định `scripts.romand_qc.color_metrics`."""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from scripts.romand_qc import (
    CIEDE2000_TEST_VECTORS,
    delta_e_ciede2000,
    evaluate_shade_delta_e,
    hex_to_rgb,
    measure_image_roi_lab,
    rgb_to_lab,
    verify_ciede2000_vectors,
)


@pytest.mark.parametrize("vector", CIEDE2000_TEST_VECTORS, ids=lambda v: str(v["id"]))
def test_sharma_wu_dalal_2005_vectors(vector: dict[str, object]) -> None:
    """Đối chiếu từng vector chuẩn Sharma-Wu-Dalal (2005) với sai số <= 1e-4."""
    lab1 = vector["lab1"]
    lab2 = vector["lab2"]
    expected = float(vector["expected"])  # type: ignore[arg-type]
    actual = delta_e_ciede2000(lab1, lab2)  # type: ignore[arg-type]
    assert abs(actual - expected) <= 1e-4, f"{vector['id']}: actual={actual}, expected={expected}"


def test_verify_ciede2000_vectors_summary() -> None:
    """Hàm tổng hợp phải chạy đủ 8 vector chuẩn và đạt trạng thái PASS."""
    report = verify_ciede2000_vectors(tolerance=1e-4)
    assert report["status"] == "PASS"
    assert report["vector_count"] == 8
    assert report["max_abs_error"] <= 1e-4


@pytest.mark.parametrize(
    ("delta_e", "expected_status"),
    [
        (0.0, "PASS"),
        (1.4999, "PASS"),
        (1.5, "WARN"),
        (2.0, "WARN"),
        (2.5, "WARN"),
        (2.5001, "FAIL"),
        (4.2, "FAIL"),
    ],
)
def test_evaluate_shade_delta_e_thresholds(delta_e: float, expected_status: str) -> None:
    """Kiểm chứng ranh giới phân loại <1.5 PASS, 1.5–2.5 WARN, >2.5 FAIL."""
    res = evaluate_shade_delta_e(delta_e)
    assert res["status"] == expected_status
    assert res["delta_e00"] == round(delta_e, 4)


@pytest.mark.parametrize("bad_value", [-0.1, float("nan"), float("inf")])
def test_evaluate_shade_delta_e_rejects_invalid(bad_value: float) -> None:
    """Giá trị Delta E âm hoặc không hữu hạn phải ném ValueError."""
    with pytest.raises(ValueError):
        evaluate_shade_delta_e(bad_value)


def test_hex_to_rgb_valid_formats() -> None:
    """Hỗ trợ mã HEX có hoặc không có dấu #, không phân biệt hoa thường."""
    assert hex_to_rgb("#A85E54") == (168, 94, 84)
    assert hex_to_rgb("  c2808a  ") == (194, 128, 138)


@pytest.mark.parametrize("bad_hex", ["", "#FFF", "#12345", "#1234567", "#GGGGGG", "not-hex"])
def test_hex_to_rgb_raises_value_error(bad_hex: str) -> None:
    """Mã HEX sai độ dài hoặc ký tự ngoài hệ 16 phải ném ValueError."""
    with pytest.raises(ValueError):
        hex_to_rgb(bad_hex)


def test_delta_e_rejects_invalid_inputs() -> None:
    """Kiểm tra validate bộ 3 L*a*b* và trọng số kL/kC/kH dương."""
    with pytest.raises(ValueError):
        delta_e_ciede2000((50.0, 0.0), (50.0, 0.0, 0.0))
    with pytest.raises(ValueError):
        delta_e_ciede2000((50.0, math.nan, 0.0), (50.0, 0.0, 0.0))
    with pytest.raises(ValueError):
        delta_e_ciede2000((50.0, 0.0, 0.0), (50.0, 0.0, 0.0), k_l=0.0)


def test_measure_image_roi_lab_excludes_transparent_and_white(tmp_path: Path) -> None:
    """ROI phải loại đúng pixel trong suốt và nền trắng cực biên khi tính L*a*b*."""
    target_rgb = hex_to_rgb("#A85E54")
    canvas = np.zeros((40, 40, 4), dtype=np.uint8)
    canvas[:, :] = (*target_rgb, 255)
    # 10x10 pixel trong suốt (alpha=0) và 10x10 pixel nền trắng cực biên (255,255,255)
    canvas[0:10, 0:10] = (0, 255, 0, 0)
    canvas[0:10, 10:20] = (255, 255, 255, 255)
    img_path = tmp_path / "swatch_roi.png"
    Image.fromarray(canvas, mode="RGBA").save(img_path)

    result = measure_image_roi_lab(img_path, (0, 0, 40, 40))
    expected_lab = rgb_to_lab(np.array(target_rgb))

    assert result["total_pixels"] == 1600
    assert result["excluded_pixels"] == 200
    assert result["valid_pixels"] == 1400
    assert result["fallback_used"] is False
    assert result["dominant_hex"] == "#A85E54"
    assert delta_e_ciede2000(result["mean_lab"], expected_lab) < 0.05


def test_measure_image_roi_lab_fallback_and_invalid_box(tmp_path: Path) -> None:
    """Xử lý fallback khi toàn bộ ROI là nền trắng và báo lỗi khi box ngoài ảnh."""
    white = np.full((20, 20, 4), 255, dtype=np.uint8)
    img_path = tmp_path / "white_only.png"
    Image.fromarray(white, mode="RGBA").save(img_path)

    result = measure_image_roi_lab(img_path, (0, 0, 20, 20))
    assert result["fallback_used"] is True
    assert result["valid_pixels"] == 400

    with pytest.raises(ValueError):
        measure_image_roi_lab(img_path, (30, 30, 40, 40))
