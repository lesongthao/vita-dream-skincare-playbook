"""Gói kiểm định xác định (Tầng 0 & Tầng 1) cho chiến dịch son rom&nd.

Cung cấp các công cụ thuần Pillow, NumPy và thư viện chuẩn Python để đo màu
CIEDE2000, rà soát tuân thủ quảng cáo mỹ phẩm Việt Nam, kiểm tra sơ đồ
workflow Vita Dream, kiểm định thông số kênh/Circuit Breaker và xuất manifest.
"""

from .color_metrics import (
    CIEDE2000_TEST_VECTORS,
    delta_e_ciede2000,
    evaluate_shade_delta_e,
    hex_to_rgb,
    measure_image_roi_lab,
    relative_luminance,
    rgb_to_lab,
    verify_ciede2000_vectors,
)
from .compliance_linter import (
    lint_copy,
    lint_creative_slots,
    load_compliance_rules,
    strip_vietnamese_accents,
)
from .export_manifest import (
    MANIFEST_COLUMNS,
    build_naming_convention,
    export_manifest_csv,
)
from .spec_and_router import (
    DEFAULT_SAFE_ZONES,
    check_asset_spec,
    route_qc_tier2,
)
from .workflow_validator import (
    VALID_NODE_TYPES,
    validate_workflow,
    validate_workflow_file,
)

__all__ = [
    "CIEDE2000_TEST_VECTORS",
    "DEFAULT_SAFE_ZONES",
    "MANIFEST_COLUMNS",
    "VALID_NODE_TYPES",
    "build_naming_convention",
    "check_asset_spec",
    "delta_e_ciede2000",
    "evaluate_shade_delta_e",
    "export_manifest_csv",
    "hex_to_rgb",
    "lint_copy",
    "lint_creative_slots",
    "load_compliance_rules",
    "measure_image_roi_lab",
    "relative_luminance",
    "rgb_to_lab",
    "route_qc_tier2",
    "strip_vietnamese_accents",
    "validate_workflow",
    "validate_workflow_file",
    "verify_ciede2000_vectors",
]
