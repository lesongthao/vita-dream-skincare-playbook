"""Các phép đo màu sắc xác định cho kiểm định son rom&nd (0 credit LLM).

Kế thừa công thức `relative_luminance` và `rgb_to_lab` (CIE L*a*b* D65) từ
mã gốc PoC Challenge 0, đồng thời triển khai đầy đủ sai khác màu CIEDE2000
theo chuẩn toán học Sharma-Wu-Dalal (2005) với trọng số kL=kC=kH=1.
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

# Trích từ Bảng 1 bài báo Sharma, Wu & Dalal (2005), Color Res. Appl. 30(1):21-30
CIEDE2000_TEST_VECTORS: tuple[dict[str, Any], ...] = (
    {
        "id": "SWD-01",
        "lab1": (50.0000, 2.6772, -79.7751),
        "lab2": (50.0000, 0.0000, -82.7485),
        "expected": 2.0425,
    },
    {
        "id": "SWD-02",
        "lab1": (50.0000, 3.1571, -77.2803),
        "lab2": (50.0000, 0.0000, -82.7485),
        "expected": 2.8615,
    },
    {
        "id": "SWD-07",
        "lab1": (50.0000, 0.0000, 0.0000),
        "lab2": (50.0000, -1.0000, 2.0000),
        "expected": 2.3669,
    },
    {
        "id": "SWD-10",
        "lab1": (50.0000, 2.5000, 0.0000),
        "lab2": (73.0000, 25.0000, -18.0000),
        "expected": 27.1492,
    },
    {
        "id": "SWD-16",
        "lab1": (50.0000, -1.3802, -84.2814),
        "lab2": (50.0000, 0.0000, -82.7485),
        "expected": 1.0000,
    },
    {
        "id": "SWD-20",
        "lab1": (50.0000, 2.4900, -0.0010),
        "lab2": (50.0000, -2.4900, 0.0009),
        "expected": 7.1792,
    },
    {
        "id": "SWD-24",
        "lab1": (50.0000, 2.5000, 0.0000),
        "lab2": (50.0000, 0.0000, -2.5000),
        "expected": 4.3065,
    },
    {
        "id": "SWD-34",
        "lab1": (60.2574, -34.0099, 36.2677),
        "lab2": (60.4626, -34.1751, 39.4387),
        "expected": 1.2644,
    },
)


def hex_to_rgb(hex_color: str) -> tuple[int, int, int]:
    """Chuyển mã màu HEX (#RRGGBB hoặc RRGGBB) sang bộ 3 RGB nguyên [0..255]."""
    cleaned = hex_color.strip().lstrip("#")
    if len(cleaned) != 6:
        raise ValueError(f"Mã màu HEX không hợp lệ: {hex_color!r}")
    try:
        return (int(cleaned[0:2], 16), int(cleaned[2:4], 16), int(cleaned[4:6], 16))
    except ValueError as exc:
        raise ValueError(f"Mã màu HEX chứa ký tự không hợp lệ: {hex_color!r}") from exc


def relative_luminance(rgb: np.ndarray) -> np.ndarray:
    """Tính độ chói tương đối theo chuẩn WCAG 2.1 từ mảng RGB [0..255]."""
    channel = np.clip(np.asarray(rgb, dtype=np.float64) / 255.0, 0.0, 1.0)
    linear = np.where(
        channel <= 0.03928,
        channel / 12.92,
        np.power((channel + 0.055) / 1.055, 2.4),
    )
    return 0.2126 * linear[..., 0] + 0.7152 * linear[..., 1] + 0.0722 * linear[..., 2]


def rgb_to_lab(rgb: np.ndarray) -> np.ndarray:
    """Chuyển mảng RGB [0..255] sang không gian CIE L*a*b* (nguồn sáng D65)."""
    c = np.clip(np.asarray(rgb, dtype=np.float64) / 255.0, 0.0, 1.0)
    lin = np.where(c <= 0.04045, c / 12.92, np.power((c + 0.055) / 1.055, 2.4))
    # Quy đổi tuyến tính sRGB sang XYZ chuẩn hóa theo điểm trắng D65
    x = (lin[..., 0] * 0.4124564 + lin[..., 1] * 0.3575761 + lin[..., 2] * 0.1804375) / 0.95047
    y = (lin[..., 0] * 0.2126729 + lin[..., 1] * 0.7151522 + lin[..., 2] * 0.0721750) / 1.00000
    z = (lin[..., 0] * 0.0193339 + lin[..., 1] * 0.1191920 + lin[..., 2] * 0.9503041) / 1.08883

    def _f(t: np.ndarray) -> np.ndarray:
        """Hàm phi tuyến chuẩn CIE cho chuyển đổi XYZ sang L*a*b*."""
        return np.where(t > 0.008856, np.cbrt(t), 7.787 * t + 16.0 / 116.0)

    fx, fy, fz = _f(x), _f(y), _f(z)
    l_star = 116.0 * fy - 16.0
    a_star = 500.0 * (fx - fy)
    b_star = 200.0 * (fy - fz)
    return np.stack([l_star, a_star, b_star], axis=-1)


def _hue_angle_deg(a_prime: float, b_star: float) -> float:
    """Tính góc sắc thái h' trong khoảng [0, 360) theo Sharma-Wu-Dalal (2005)."""
    if a_prime == 0.0 and b_star == 0.0:
        return 0.0
    angle = math.degrees(math.atan2(b_star, a_prime))
    return angle + 360.0 if angle < 0.0 else angle


def _delta_hue_deg(c1_p: float, c2_p: float, h1_p: float, h2_p: float) -> float:
    """Tính sai khác góc sắc thái có dấu delta_h' xử lý đúng biên 0/360 độ."""
    if c1_p * c2_p == 0.0:
        return 0.0
    diff = h2_p - h1_p
    if abs(diff) <= 180.0:
        return diff
    return diff - 360.0 if diff > 180.0 else diff + 360.0


def _mean_hue_deg(c1_p: float, c2_p: float, h1_p: float, h2_p: float) -> float:
    """Tính góc sắc thái trung bình H_bar' xử lý đúng vùng quấn vòng 360 độ."""
    total = h1_p + h2_p
    if c1_p * c2_p == 0.0:
        return total
    if abs(h1_p - h2_p) <= 180.0:
        return 0.5 * total
    return 0.5 * (total + 360.0) if total < 360.0 else 0.5 * (total - 360.0)


def _validate_lab_triplet(lab: Sequence[float] | np.ndarray, label: str) -> tuple[float, float, float]:
    """Xác thực một bộ 3 giá trị CIE L*a*b* hữu hạn."""
    arr = np.asarray(lab, dtype=np.float64)
    if arr.shape != (3,) or not np.all(np.isfinite(arr)):
        raise ValueError(f"{label} phải là bộ 3 số thực hữu hạn (L*, a*, b*). Nhận: {lab!r}")
    return (float(arr[0]), float(arr[1]), float(arr[2]))


def delta_e_ciede2000(
    lab1: Sequence[float] | np.ndarray,
    lab2: Sequence[float] | np.ndarray,
    k_l: float = 1.0,
    k_c: float = 1.0,
    k_h: float = 1.0,
) -> float:
    """Tính khoảng cách màu Delta E 2000 theo chuẩn Sharma-Wu-Dalal (2005)."""
    l1, a1, b1 = _validate_lab_triplet(lab1, "lab1")
    l2, a2, b2 = _validate_lab_triplet(lab2, "lab2")
    if k_l <= 0.0 or k_c <= 0.0 or k_h <= 0.0:
        raise ValueError("Các trọng số k_l, k_c, k_h phải lớn hơn 0.")

    c1_star = math.hypot(a1, b1)
    c2_star = math.hypot(a2, b2)
    c_bar_pow7 = (0.5 * (c1_star + c2_star)) ** 7
    twenty_five_pow7 = 25.0**7
    # Hệ số hiệu chỉnh trục a* cho các màu trung tính gần xám
    g_factor = 0.5 * (1.0 - math.sqrt(c_bar_pow7 / (c_bar_pow7 + twenty_five_pow7)))
    a1_p, a2_p = (1.0 + g_factor) * a1, (1.0 + g_factor) * a2
    c1_p, c2_p = math.hypot(a1_p, b1), math.hypot(a2_p, b2)
    h1_p, h2_p = _hue_angle_deg(a1_p, b1), _hue_angle_deg(a2_p, b2)

    dl_p = l2 - l1
    dc_p = c2_p - c1_p
    dh_deg = _delta_hue_deg(c1_p, c2_p, h1_p, h2_p)
    dh_p = 2.0 * math.sqrt(c1_p * c2_p) * math.sin(math.radians(dh_deg) * 0.5)

    l_bar_p = 0.5 * (l1 + l2)
    c_bar_p = 0.5 * (c1_p + c2_p)
    h_bar_p = _mean_hue_deg(c1_p, c2_p, h1_p, h2_p)
    t_term = (
        1.0
        - 0.17 * math.cos(math.radians(h_bar_p - 30.0))
        + 0.24 * math.cos(math.radians(2.0 * h_bar_p))
        + 0.32 * math.cos(math.radians(3.0 * h_bar_p + 6.0))
        - 0.20 * math.cos(math.radians(4.0 * h_bar_p - 63.0))
    )
    d_theta = 30.0 * math.exp(-(((h_bar_p - 275.0) / 25.0) ** 2))
    c_bar_p_pow7 = c_bar_p**7
    r_c = 2.0 * math.sqrt(c_bar_p_pow7 / (c_bar_p_pow7 + twenty_five_pow7))
    l_shift_sq = (l_bar_p - 50.0) ** 2
    s_l = 1.0 + (0.015 * l_shift_sq) / math.sqrt(20.0 + l_shift_sq)
    s_c = 1.0 + 0.045 * c_bar_p
    s_h = 1.0 + 0.015 * c_bar_p * t_term
    r_t = -math.sin(math.radians(2.0 * d_theta)) * r_c

    term_l = dl_p / (k_l * s_l)
    term_c = dc_p / (k_c * s_c)
    term_h = dh_p / (k_h * s_h)
    radicand = term_l**2 + term_c**2 + term_h**2 + r_t * term_c * term_h
    return math.sqrt(max(radicand, 0.0))


def verify_ciede2000_vectors(tolerance: float = 1e-4) -> dict[str, Any]:
    """Đối chiếu hàm `delta_e_ciede2000` với bộ test vector chuẩn 2005."""
    results: list[dict[str, Any]] = []
    max_abs_err = 0.0
    for vec in CIEDE2000_TEST_VECTORS:
        actual = delta_e_ciede2000(vec["lab1"], vec["lab2"])
        abs_err = abs(actual - float(vec["expected"]))
        max_abs_err = max(max_abs_err, abs_err)
        results.append(
            {
                "id": vec["id"],
                "expected": vec["expected"],
                "actual": round(actual, 6),
                "abs_error": round(abs_err, 7),
                "status": "PASS" if abs_err <= tolerance else "FAIL",
            }
        )
    all_passed = all(row["status"] == "PASS" for row in results)
    return {
        "status": "PASS" if all_passed else "FAIL",
        "tolerance": tolerance,
        "max_abs_error": round(max_abs_err, 7),
        "vector_count": len(results),
        "results": results,
    }


def evaluate_shade_delta_e(delta_e: float) -> dict[str, Any]:
    """Phân loại ngưỡng lệch màu son theo quy chuẩn kiểm định rom&nd."""
    value = float(delta_e)
    if not math.isfinite(value) or value < 0.0:
        raise ValueError(f"Giá trị Delta E 2000 không hợp lệ: {delta_e!r}")
    if value < 1.5:
        status, detail = "PASS", "Độ lệch màu rất nhỏ, khó phân biệt bằng mắt thường."
    elif value <= 2.5:
        status, detail = "WARN", "Lệch màu mức cảnh báo; cần kiểm tra ánh sáng hoặc cân chỉnh LUT."
    else:
        status, detail = "FAIL", "Lệch màu rõ rệt vượt ngưỡng thương mại (> 2.5); chặn xuất bản."
    return {
        "delta_e00": round(value, 4),
        "status": status,
        "threshold": "< 1.5 PASS | 1.5–2.5 WARN | > 2.5 FAIL",
        "detail": detail,
    }


def _clip_roi_box(box: tuple[int, int, int, int], width: int, height: int) -> tuple[int, int, int, int]:
    """Cắt vùng ROI theo biên ảnh và kiểm tra diện tích dương."""
    if len(box) != 4:
        raise ValueError(f"box phải gồm đúng 4 tọa độ (x1, y1, x2, y2). Nhận: {box!r}")
    x1, y1, x2, y2 = (max(0, int(box[0])), max(0, int(box[1])), min(width, int(box[2])), min(height, int(box[3])))
    if x2 <= x1 or y2 <= y1:
        raise ValueError(f"Vùng ROI rỗng hoặc nằm ngoài kích thước ảnh {width}x{height}: {box!r}")
    return (x1, y1, x2, y2)


def measure_image_roi_lab(
    image_path: Path | str,
    box: tuple[int, int, int, int],
    exclude_white_threshold: int | None = 248,
    exclude_alpha_threshold: int = 20,
) -> dict[str, Any]:
    """Đo giá trị trung bình và trung vị CIE L*a*b* của vùng swatch/packshot.

    Tự động loại bỏ pixel trong suốt và (tùy chọn) pixel nền trắng cực biên
    để tránh kéo sai sắc độ son về phía trắng.
    """
    path = Path(image_path)
    with Image.open(path) as img:
        rgba = np.asarray(img.convert("RGBA"))
        width, height = img.size

    x1, y1, x2, y2 = _clip_roi_box(box, width, height)
    roi = rgba[y1:y2, x1:x2]
    alpha_mask = roi[..., 3] > exclude_alpha_threshold
    if exclude_white_threshold is not None:
        rgb_part = roi[..., :3]
        not_white = ~np.all(rgb_part >= exclude_white_threshold, axis=-1)
        valid_mask = alpha_mask & not_white
    else:
        valid_mask = alpha_mask

    fallback_used = not bool(np.any(valid_mask))
    if fallback_used:
        # Khi toàn bộ ROI là nền trắng/trong suốt thì rơi về toàn bộ pixel có alpha hợp lệ hoặc toàn ROI
        valid_rgb = roi[alpha_mask, :3] if np.any(alpha_mask) else roi[..., :3].reshape(-1, 3)
    else:
        valid_rgb = roi[valid_mask, :3]

    lab_pixels = rgb_to_lab(valid_rgb)
    mean_lab = np.mean(lab_pixels, axis=0)
    median_lab = np.median(lab_pixels, axis=0)
    median_rgb = np.median(valid_rgb, axis=0)
    mean_rgb = np.mean(valid_rgb, axis=0)
    med_int = [int(round(float(v))) for v in np.clip(median_rgb, 0, 255)]
    total_pixels = int(roi.shape[0] * roi.shape[1])
    valid_pixels = int(valid_rgb.shape[0])

    return {
        "file": path.name,
        "box": [x1, y1, x2, y2],
        "total_pixels": total_pixels,
        "valid_pixels": valid_pixels,
        "excluded_pixels": total_pixels - valid_pixels,
        "fallback_used": fallback_used,
        "mean_lab": [round(float(v), 4) for v in mean_lab],
        "median_lab": [round(float(v), 4) for v in median_lab],
        "mean_rgb": [round(float(v), 2) for v in mean_rgb],
        "median_rgb": med_int,
        "dominant_hex": f"#{med_int[0]:02X}{med_int[1]:02X}{med_int[2]:02X}",
    }
