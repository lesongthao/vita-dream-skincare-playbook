"""Đo thông số ảnh cục bộ và xuất dữ liệu bài tập với giới hạn nguồn."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

if __package__:
    from .creative_inputs import RAW_ITEMS
else:
    from creative_inputs import RAW_ITEMS

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
DATA_DIR = ROOT / "data"

# Bảng màu SOLA LAB (Warm Editorial Skincare)
BRAND_PALETTE_RGB = np.array(
    [
        [247, 244, 238],  # Warm Ivory
        [223, 216, 204],  # Travertine Stone
        [201, 138, 46],   # Amber Gold Ring
        [43, 37, 32],     # Deep Espresso Text
        [184, 221, 227],  # Cooling Aqua Accent
        [255, 255, 255],  # Pure Pearl White
    ],
    dtype=np.float64,
)

def _relative_luminance(rgb: np.ndarray) -> np.ndarray:
    """Đổi RGB sang độ sáng tương đối."""
    c = np.clip(rgb.astype(np.float64) / 255.0, 0.0, 1.0)
    lin = np.where(c <= 0.03928, c / 12.92, np.power((c + 0.055) / 1.055, 2.4))
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def _audit_image(path: Path, expected_ratio: str) -> dict[str, Any]:
    """Tính chỉ báo bố cục theo ngưỡng nội bộ."""
    with Image.open(path) as img:
        rgb = np.asarray(img.convert("RGB"))
        w, h = img.size

    ratio_map = {"1:1": 1.0, "4:5": 0.8, "9:16": 9.0 / 16.0}
    actual_ratio = w / max(h, 1)
    ratio_err = abs(actual_ratio - ratio_map.get(expected_ratio, actual_ratio))

    lum = _relative_luminance(rgb)
    # Độ sạch khoảng trống trên cùng (20% trên) để đặt dòng Hook text
    top_band = lum[: int(h * 0.20), :]
    top_std = float(np.std(top_band))
    top_mean = float(np.mean(top_band))

    # Mức độ đơn giản vùng Safe-Zone mép phải (18% phải) trên ảnh 9:16
    right_edge_std = float(np.std(lum[int(h * 0.35) : int(h * 0.85), int(w * 0.82) :]))

    # Khoảng cách màu trung bình (RGB Euclidean chuẩn hóa) tới bảng màu SOLA LAB
    sampled = rgb[::8, ::8].reshape(-1, 3).astype(np.float64)
    dists = np.linalg.norm(sampled[:, None, :] - BRAND_PALETTE_RGB[None, :, :], axis=-1)
    mean_palette_dist = float(np.mean(np.min(dists, axis=1)))
    brand_harmony_pct = round(max(0.0, min(100.0, 100.0 - (mean_palette_dist / 120.0) * 100.0)), 1)

    # Điểm QC tổng hợp (0..100) dựa trên tiêu chí thực đo
    score = 100
    flags: list[str] = []
    if ratio_err > 0.02:
        score -= 15
        flags.append(f"Sai số tỉ lệ {ratio_err:.3f}")
    if top_std > 0.22:
        score -= 8
        flags.append("Độ lệch chuẩn độ sáng dải trên vượt 0,22")
    if expected_ratio == "9:16" and right_edge_std > 0.20:
        score -= 7
        flags.append("Độ lệch chuẩn độ sáng dải phải vượt 0,20")
    if brand_harmony_pct < 70.0:
        score -= 6
        flags.append("Điểm gần bảng màu tham chiếu dưới 70 trên thang 100")

    status = "trong_ngưỡng" if score >= 85 else "cần_xem"
    return {
        "width": w,
        "height": h,
        "file_size_kb": round(path.stat().st_size / 1024.0, 1),
        "ratio_ok": ratio_err <= 0.02,
        "headline_zone_calmness": round(max(0.0, 1.0 - top_std * 2.5) * 100.0, 1),
        "headline_zone_luminance": round(top_mean, 3),
        "right_band_std": round(right_edge_std, 4) if expected_ratio == "9:16" else None,
        "brand_harmony_pct": brand_harmony_pct,
        "qc_score": score,
        "qc_status": status,
        "qc_flags": flags,
    }


def _audit_non_image(item: dict[str, Any], path: Path) -> dict[str, Any]:
    """Đo dung lượng, giữ thông số trình phát đã ghi nhận, không chấm điểm âm thanh hay video."""
    return {
        "file_size_kb": round(path.stat().st_size / 1024.0, 1),
        "duration_s": item["duration_s"],
        "resolution": item.get("resolution", "MP3 Audio"),
        "qc_score": None,
        "qc_status": "chưa_chấm",
        "qc_flags": [],
    }


def _write_reports(summary: dict[str, Any], items: list[dict[str, Any]]) -> None:
    """Ghi danh mục và chỉ báo, giữ mô tả phạm vi trong cả hai báo cáo."""
    audit = [{"id": x["id"], **x["qc"]} for x in items]
    reports = {"creatives": (summary, items), "qc_audit": (summary["qc_summary"], audit)}
    for name, (overview, rows) in reports.items():
        payload = {"summary": overview, "items": rows}
        text = json.dumps(payload, ensure_ascii=False, indent=2)
        (DATA_DIR / f"{name}.json").write_text(text + "\n", encoding="utf-8")


def main() -> None:
    """Đọc thông số tệp và xuất data/creatives.json + data/qc_audit.json."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    enriched: list[dict[str, Any]] = []
    total_render = 0.0
    total_overhead = 0.0
    total_bytes = 0

    for item in RAW_ITEMS:
        fpath = ASSETS_DIR / item["file"]
        if not fpath.exists():
            raise FileNotFoundError(f"Thiếu tệp hiện vật thật: {fpath}")
        qc = _audit_image(fpath, item["ratio"]) if item["modality"] == "image" else _audit_non_image(item, fpath)
        total_cr = round(item["render_credits"] + item["overhead_credits"], 1)
        total_render += item["render_credits"]
        total_overhead += item["overhead_credits"]
        total_bytes += fpath.stat().st_size
        enriched.append(
            {
                **item,
                "asset_path": f"assets/{item['file']}",
                "total_credits": total_cr,
                "qc": qc,
            }
        )

    total_credits = round(total_render + total_overhead, 1)
    summary = {
        "scope": "20 tệp AI có sẵn của đề bài giả định, không gắn với lượt chạy sơ đồ. Câu lệnh mô tả ý tưởng thiết kế. Công dụng trong lời đọc và thông số trên nhãn chưa được kiểm chứng.",
        "metadata_source": "Mô hình, độ trễ và credit do người soạn khai báo, chưa đối soát nhật ký hoặc hóa đơn.",
        "brand": "SOLA LAB / Invisible Air UV Gel SPF50+ PA++++",
        "total_artifacts": len(enriched),
        "counts": {
            "anchors": sum(1 for x in enriched if x["funnel"] == "ANCHOR"),
            "ads_images": sum(1 for x in enriched if x["modality"] == "image" and x["funnel"] != "ANCHOR"),
            "videos": sum(1 for x in enriched if x["modality"] == "video"),
            "voiceovers": sum(1 for x in enriched if x["modality"] == "audio"),
            "music": sum(1 for x in enriched if x["modality"] == "music"),
        },
        "credits": {
            "render": round(total_render, 1),
            "overhead": round(total_overhead, 1),
            "total": total_credits,
        },
        "qc_summary": {
            "scope": "Điểm ảnh theo ngưỡng tự đặt. Không xác nhận vùng an toàn, nhận diện, công dụng hoặc duyệt quảng cáo.",
            "media_source": "Dung lượng đo từ tệp. Thời lượng phát và độ phân giải video ghi lại từ Edge, không đo lại trong script.",
            "images_scored": sum(x["qc"]["qc_score"] is not None for x in enriched),
            "images_to_review": sum(x["qc"]["qc_status"] == "cần_xem" for x in enriched),
            "total_bytes": total_bytes,
        },
    }

    _write_reports(summary, enriched)
    print("Đã tổng hợp dữ liệu cục bộ")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
