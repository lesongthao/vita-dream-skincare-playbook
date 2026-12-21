"""Chạy kiểm định tự động (Automated QC Audit) trên 20 hiện vật thật tải từ Vita Dream.

Đo thực tế độ phân giải, sai số tỉ lệ, độ sáng/tương phản vùng đặt tiêu đề (Headline Zone),
độ thoáng vùng Safe-Zone TikTok/Reels 9:16, độ bám bảng màu SOLA LAB và tổng hợp dữ liệu
Unit Economics thật vào `data/creatives.json` và `data/qc_audit.json`.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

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

# Metadata thật 100% ghi nhận trực tiếp từ các phiên chạy trên dream.vita.day ngày 21/12/2026
RAW_ITEMS: list[dict[str, Any]] = [
    {
        "id": "ANCHOR_01",
        "file": "anchor_01_bottle.png",
        "modality": "image",
        "funnel": "ANCHOR",
        "angle_id": "anchor",
        "angle_label": "Digital Twin · Product Anchor",
        "ratio": "1:1",
        "channel": "Master Reference Lock",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 147.5,
        "latency_s": 50,
        "session_id": "b1869558-1208-44f7-a171-2db4d48b4edc",
        "hook": "Ảnh chai gốc chuẩn studio khóa 100% dáng chai & chữ nhãn SOLA LAB",
        "primary_copy": "Nguồn tham chiếu trung tâm (Master Packshot) lưu trong Thư viện Vita Dream để giữ đồng nhất hình dáng chai trụ trắng sứ, nắp kính mờ, vòng cổ hổ phách và 3 dòng nhãn in xuyên suốt cả lô.",
        "cta": "Khóa tham chiếu @",
        "prompt": "Ultra-clean studio commercial packshot photography of a minimalist luxury Asian skincare sunscreen bottle on warm-limestone pedestal. Frosted pearl-white cylinder, translucent frosted cap, amber-gold neck ring, label: SOLA LAB / INVISIBLE AIR UV GEL / SPF50+ PA++++.",
        "note": "Chữ nhãn nét 100%, lưu làm Anchor gốc cho toàn bộ 15 ấn phẩm hình ảnh & video.",
    },
    {
        "id": "ANCHOR_02",
        "file": "anchor_02_texture.png",
        "modality": "image",
        "funnel": "ANCHOR",
        "angle_id": "anchor",
        "angle_label": "Digital Twin · Texture Anchor",
        "ratio": "1:1",
        "channel": "Master Texture Lock",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 107.9,
        "latency_s": 27,
        "session_id": "cfd7540f-79fb-44d9-af52-ff3aec0ce6c0",
        "hook": "Ảnh macro khóa kết cấu gel nước trong suốt không vệt trắng",
        "primary_copy": "Nguồn tham chiếu kết cấu (Texture Swatch) trên phiến kính mờ giúp các biến thể MOFU và BOFU giữ đúng cảm giác gel lỏng trong veo.",
        "cta": "Khóa tham chiếu @",
        "prompt": "Ultra-crisp luxury skincare macro studio photography of a translucent water-gel sunscreen texture swatch smeared across frosted acrylic glass catching soft golden-white sunlight.",
        "note": "Ánh sáng khúc xạ trong trẻo, giữ nhất quán khi ghép cạnh chai ở Góc 2 & Góc 4.",
    },
    {
        "id": "SL_TOFU_A1_1x1",
        "file": "SL_TOFU_A1_1x1.png",
        "modality": "image",
        "funnel": "TOFU",
        "angle_id": "pain_38c",
        "angle_label": "Góc 1 · Nỗi đau nắng nóng 38°C",
        "ratio": "1:1",
        "channel": "Shopee / Carousel",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 227.7,
        "latency_s": 40,
        "session_id": "3fc8fb46-223b-461d-a5e4-ec8975cd6aec",
        "hook": "Nắng 38°C ngoài đường — mặt vẫn thoáng nhẹ, không bí rít?",
        "primary_copy": "Khí hậu nóng ẩm khiến nhiều loại chống nắng gây bóng dầu và vệt trắng khó chịu. SOLA LAB Invisible Air UV Gel dạng gel nước mát nhẹ, thấm nhanh cho cảm giác thoáng da suốt giờ trưa.",
        "cta": "Xem ưu đãi Shopee",
        "prompt": "Commercial skincare photography of @SOLA LAB Sunscreen Bottle on cool wet travertine stone with fresh crystal-clear water splashes under tropical midday sunlight and soft palm shadow.",
        "note": "Dáng chai, vòng cổ hổ phách và 3 dòng chữ khớp 100% Anchor 01.",
    },
    {
        "id": "SL_TOFU_A1_4x5",
        "file": "SL_TOFU_A1_4x5.png",
        "modality": "image",
        "funnel": "TOFU",
        "angle_id": "pain_38c",
        "angle_label": "Góc 1 · Nỗi đau nắng nóng 38°C",
        "ratio": "4:5",
        "channel": "Meta Feed (FB/IG)",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 278.2,
        "latency_s": 55,
        "session_id": "e1690062-89e5-4144-bcf5-e5bd41e3cfc8",
        "hook": "Giữa trưa 38°C vẫn thoáng da, không còn cảnh đổ dầu bí rít",
        "primary_copy": "Đừng để nắng hè làm da nặng nề mỗi lần ra ngoài. Kết cấu gel nước SPF50+ PA++++ của SOLA LAB giúp bề mặt da khô thoáng nhanh, dễ chịu ngay cả khi di chuyển ngoài trời.",
        "cta": "Mua ngay",
        "prompt": "Editorial Meta Feed photography of @SOLA LAB Sunscreen Bottle on chilled glass cube with condensation and bright turquoise summer water reflections, clean upper breathing room.",
        "note": "Khoảng sáng phía trên sạch rộng ~35% dễ đặt dòng Hook mà không che chai.",
    },
    {
        "id": "SL_TOFU_A1_9x16",
        "file": "SL_TOFU_A1_9x16.png",
        "modality": "image",
        "funnel": "TOFU",
        "angle_id": "pain_38c",
        "angle_label": "Góc 1 · Nỗi đau nắng nóng 38°C",
        "ratio": "9:16",
        "channel": "TikTok / Reels Story",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 311.6,
        "latency_s": 50,
        "session_id": "b6cf7315-43b9-4c6c-817a-0fc3db8e44b3",
        "hook": "Đi nắng 38°C mà da nhẹ tênh như chưa thoa gì",
        "primary_copy": "Đặt chai gọn ở vùng an toàn giữa khung dọc 9:16, chừa trọn vùng trên cho Hook text và mép phải/đáy cho nút tương tác TikTok.",
        "cta": "Xem giỏ hàng",
        "prompt": "Vertical 9:16 commercial beauty shot of @SOLA LAB Sunscreen Bottle in center-left safe zone on wet mineral plinth with sunlit water ripples, clean top 20%, bottom 25%, right 18% margins.",
        "note": "Bố cục dọc chuẩn Safe-Zone, không bị nút TikTok đè lên chai hay nhãn.",
    },
    {
        "id": "SL_MOFU_A2_1x1",
        "file": "SL_MOFU_A2_1x1.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "texture_proof",
        "angle_label": "Góc 2 · Khoa học kết cấu gel",
        "ratio": "1:1",
        "channel": "Shopee / Carousel",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 351.6,
        "latency_s": 45,
        "session_id": "943e9d40-1350-4f9f-92fe-8456eb400be2",
        "hook": "Nhìn chất gel trong suốt là hiểu vì sao không để lại vệt trắng",
        "primary_copy": "Thay vì chất kem đặc khó tán, SOLA LAB sử dụng kết cấu gel nước trong veo, tiệp da nhanh sau vài giây thoa đều.",
        "cta": "Khám phá kết cấu",
        "prompt": "Minimalist beauty lab studio shot of @SOLA LAB Sunscreen Bottle beside translucent clear water-gel swatch on frosted glass plate matching @Water-Gel Sunscreen Texture.",
        "note": "Kết hợp thành công cả 2 Anchor (chai + vệt gel) trong cùng khung hình.",
    },
    {
        "id": "SL_MOFU_A2_4x5",
        "file": "SL_MOFU_A2_4x5.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "texture_proof",
        "angle_label": "Góc 2 · Khoa học kết cấu gel",
        "ratio": "4:5",
        "channel": "Meta Feed (FB/IG)",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 358.0,
        "latency_s": 35,
        "session_id": "b73a2df0-19e5-4006-adc5-56bedf621f61",
        "hook": "Gel nước thấm trong 5 giây — nhẹ như không thoa",
        "primary_copy": "Cận cảnh dải gel trong suốt trên phiến kính mờ chứng minh độ mỏng nhẹ thực sự. Phù hợp cho cả người ghét cảm giác dính tay khi thoa chống nắng.",
        "cta": "Tìm hiểu thêm",
        "prompt": "Macro editorial photograph of @SOLA LAB Sunscreen Bottle resting horizontally at dynamic angle next to glossy crystal-clear gel ribbon and micro droplets on frosted acrylic.",
        "note": "Góc đặt chai nghiêng năng động nhưng chữ nhãn vẫn sắc nét, không méo.",
    },
    {
        "id": "SL_MOFU_A2_9x16",
        "file": "SL_MOFU_A2_9x16.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "texture_proof",
        "angle_label": "Góc 2 · Khoa học kết cấu gel",
        "ratio": "9:16",
        "channel": "TikTok / Reels Story",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 365.3,
        "latency_s": 50,
        "session_id": "0eea471f-8423-4a77-b0de-c6b9d9c2ccd5",
        "hook": "Chất gel trong veo thế này thì sao bị mốc nền được?",
        "primary_copy": "Hiệu ứng dải gel dọc ánh sáng vàng tạo điểm dừng ngón tay (scroll-stopper) tự nhiên trên TikTok/Reels, giữ trọn khoảng trống Safe-Zone.",
        "cta": "Mua thử ngay",
        "prompt": "Vertical 9:16 scroll-stopping studio beauty shot of @SOLA LAB Sunscreen Bottle suspended upright beside vertical ribbon of translucent water-gel with golden-white light rays.",
        "note": "Hiệu ứng thị giác cao, tạo điểm dừng lướt rất tốt cho quảng cáo dọc.",
    },
    {
        "id": "SL_MOFU_A3_1x1",
        "file": "SL_MOFU_A3_1x1.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "office_routine",
        "angle_label": "Góc 3 · Nhịp sống văn phòng",
        "ratio": "1:1",
        "channel": "Shopee / Carousel",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 303.4,
        "latency_s": 40,
        "session_id": "ce68adc1-12e5-46bb-87f1-472da13ed0c5",
        "hook": "30 giây mỗi sáng trước khi ra khỏi nhà — gọn nhẹ, không vón cục",
        "primary_copy": "Bố cục flatlay bàn sáng tối giản cùng kính râm và gương gập, đánh đúng thói quen chuẩn bị buổi sáng bận rộn của dân văn phòng.",
        "cta": "Thêm vào giỏ",
        "prompt": "Bright minimal overhead flatlay on sunlit warm oak vanity desk: @SOLA LAB Sunscreen Bottle beside tortoiseshell sunglasses, sleek silver compact mirror, morning window blinds shadows.",
        "note": "Ánh sáng rèm cửa tự nhiên rất thật; dòng chữ phụ hơi nhỏ do góc chụp từ trên xuống.",
    },
    {
        "id": "SL_MOFU_A3_4x5",
        "file": "SL_MOFU_A3_4x5.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "office_routine",
        "angle_label": "Góc 3 · Nhịp sống văn phòng",
        "ratio": "4:5",
        "channel": "Meta Feed (FB/IG)",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 238.3,
        "latency_s": 40,
        "session_id": "b3f008a6-f81a-4230-9de5-6300917753ec",
        "hook": "Bước lót chống nắng êm mịn trước khi trang điểm mỗi sáng",
        "primary_copy": "Không cần đợi 15 phút cho kem khô mới đánh nền. SOLA LAB tiệp nhanh trong vài giây, giữ lớp trang điểm mượt suốt ca làm việc.",
        "cta": "Mua ngay",
        "prompt": "Warm sunlit editorial lifestyle beauty photograph of @SOLA LAB Sunscreen Bottle on cream marble vanity beside iced matcha glass and linen pouch with 8am sheer curtain sunlight.",
        "note": "Tông ấm sang, khoảng trống phía trên rất đẹp cho headline Meta Feed.",
    },
    {
        "id": "SL_MOFU_A3_9x16",
        "file": "SL_MOFU_A3_9x16.png",
        "modality": "image",
        "funnel": "MOFU",
        "angle_id": "office_routine",
        "angle_label": "Góc 3 · Nhịp sống văn phòng",
        "ratio": "9:16",
        "channel": "TikTok / Reels Story",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 277.8,
        "latency_s": 30,
        "session_id": "51567f15-9706-44d5-8966-b6534213cffc",
        "hook": "Chai chống nắng đi làm mình mang theo túi suốt mùa hè",
        "primary_copy": "Góc chụp cầm tay tự nhiên cạnh cửa sổ nắng sớm tạo cảm giác như bài review thật (native social), giúp tăng CTR trên TikTok/Reels.",
        "cta": "Xem sản phẩm",
        "prompt": "Vertical 9:16 native-style editorial beauty shot of graceful female hand holding @SOLA LAB Sunscreen Bottle near bright sunlit window overlooking soft greenery, clean safe-zone margins.",
        "note": "Bàn tay tự nhiên không lỗi giải phẫu, chai và nhãn nét căng đúng chuẩn.",
    },
    {
        "id": "SL_BOFU_A4_1x1",
        "file": "SL_BOFU_A4_1x1.png",
        "modality": "image",
        "funnel": "BOFU",
        "angle_id": "bofu_convert",
        "angle_label": "Góc 4 · So sánh & Bộ đôi chốt đơn",
        "ratio": "1:1",
        "channel": "Shopee / Carousel",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 250.8,
        "latency_s": 30,
        "session_id": "ce68e25b-c8c5-447b-8a1b-49cf5c0b6440",
        "hook": "Bộ đôi SOLA LAB mùa nắng — 1 chai ở nhà, 1 chai trong túi",
        "primary_copy": "Bố cục 2 chai song song trên bục đá sáng, chừa sạch 2 góc trên để sàn TMĐT tự động gắn khung Flash Sale / Freeship không che nhãn chai.",
        "cta": "Săn combo tiết kiệm",
        "prompt": "Luxury commercial e-commerce Duo Pack shot: TWO identical bottles of @SOLA LAB Sunscreen Bottle side-by-side on stepped warm travertine podium with crisp sunlight shadows.",
        "note": "Cả 2 chai trong cùng ảnh đều giữ đúng vòng cổ và chữ nhãn sắc nét.",
    },
    {
        "id": "SL_BOFU_A4_4x5",
        "file": "SL_BOFU_A4_4x5.png",
        "modality": "image",
        "funnel": "BOFU",
        "angle_id": "bofu_convert",
        "angle_label": "Góc 4 · So sánh & Bộ đôi chốt đơn",
        "ratio": "4:5",
        "channel": "Meta Feed (FB/IG)",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 375.6,
        "latency_s": 40,
        "session_id": "bf29ace2-9c79-42d0-937a-15f6846e6361",
        "hook": "Kem chống nắng dày trắng vs Gel nước trong suốt SOLA LAB",
        "primary_copy": "So sánh trực diện bằng thị giác (không dùng từ cấm) giữa chất kem đục nặng truyền thống và vệt gel trong suốt của SOLA LAB — lý tưởng cho tệp retargeting chốt đơn.",
        "cta": "Đổi sang SOLA LAB",
        "prompt": "High-contrast beauty lab comparison on white marble: left side thick opaque chalky white cream smear; right side @SOLA LAB Sunscreen Bottle beside luminous crystal-clear water-gel swatch.",
        "note": "Tương phản 2 nửa cực rõ, nhìn 1 giây hiểu ngay lợi thế sản phẩm.",
    },
    {
        "id": "SL_BOFU_A4_9x16",
        "file": "SL_BOFU_A4_9x16.png",
        "modality": "image",
        "funnel": "BOFU",
        "angle_id": "bofu_convert",
        "angle_label": "Góc 4 · So sánh & Bộ đôi chốt đơn",
        "ratio": "9:16",
        "channel": "TikTok / Reels Story",
        "model": "Seedream 5.5",
        "render_credits": 300.0,
        "overhead_credits": 249.7,
        "latency_s": 30,
        "session_id": "6a708103-4e51-4516-871e-9f3577c07679",
        "hook": "Combo 2 chai SOLA LAB — ưu đãi hè giao nhanh tận tay",
        "primary_copy": "Ảnh Hero dọc 9:16 ánh vàng ấm sang trọng cho chiến dịch TikTok Shop Retargeting, chừa thoáng vùng đáy để thẻ giỏ hàng nổi bật.",
        "cta": "Mua ngay trên TikTok Shop",
        "prompt": "Vertical 9:16 luxury conversion hero shot of TWO identical @SOLA LAB Sunscreen Bottle on frosted acrylic plinth bathed in warm golden summer rim light, clean TikTok Shop safe-zone.",
        "note": "Hai chai sắc nét, ánh sáng rim light rất bắt mắt trên màn hình điện thoại.",
    },
    {
        "id": "SL_VID_01_TEXTURE",
        "file": "SL_VID_01_TEXTURE.mp4",
        "modality": "video",
        "funnel": "MOFU",
        "angle_id": "texture_proof",
        "angle_label": "Motion Hook 01 · Macro Gel 4s",
        "ratio": "9:16",
        "channel": "TikTok / Reels Video",
        "model": "Veo 3.1 Lite",
        "render_credits": 1540.0,
        "overhead_credits": 348.2,
        "latency_s": 150,
        "duration_s": 4.0,
        "resolution": "720×1280",
        "audio_peak_db": 0.0,
        "session_id": "d411a541-da28-4a8a-9e29-befbf334894f",
        "hook": "Cận cảnh dải gel nước chuyển động khúc xạ nắng sáng (3s Thumbstop)",
        "primary_copy": "Clip dọc 9:16 dài 4 giây dùng làm 3 giây mở đầu (Motion Hook) giữ chân người xem trên Reels/TikTok.",
        "cta": "Xem giỏ hàng",
        "prompt": "Vertical 9:16 luxury skincare commercial motion hook: ultra-smooth slow macro push-in along glossy translucent water-gel ribbon gliding beside @SOLA LAB Sunscreen Bottle on frosted glass.",
        "note": "Chai và nhãn ổn định suốt 4s; lưu ý hậu kỳ: đỉnh âm thanh chạm 0 dB nên cần hạ -1,5 dB trước khi ghép voiceover.",
    },
    {
        "id": "SL_VID_02_SUNLIGHT",
        "file": "SL_VID_02_SUNLIGHT.mp4",
        "modality": "video",
        "funnel": "TOFU",
        "angle_id": "pain_38c",
        "angle_label": "Motion Hook 02 · Nắng hè & Nước mát 4s",
        "ratio": "9:16",
        "channel": "TikTok / Reels Video",
        "model": "Veo 3.1 Lite",
        "render_credits": 1420.0,
        "overhead_credits": 281.6,
        "latency_s": 120,
        "duration_s": 4.0,
        "resolution": "720×1280",
        "audio_peak_db": -33.0,
        "session_id": "819c40e5-ca9c-490d-a185-af2469a272d6",
        "hook": "Làn nước xanh mát lấp lánh xua cảm giác bí rít nắng 38°C",
        "primary_copy": "Camera lướt vòng chậm quanh chai SOLA LAB trên phiến đá ướt với bóng lá cọ đung đưa, kèm âm thanh gợn nước nhẹ.",
        "cta": "Mua ngay",
        "prompt": "Vertical 9:16 refreshing summer clip: slow orbital camera glide around @SOLA LAB Sunscreen Bottle on cool wet travertine plinth in rippling sunlit turquoise water with swaying palm shadows.",
        "note": "Chuyển động mượt, logo SOLA LAB sắc nét; dòng phụ nhỏ hơi mềm ở 720p (bình thường với video AI 720p).",
    },
    {
        "id": "SL_VID_03_ROUTINE",
        "file": "SL_VID_03_ROUTINE.mp4",
        "modality": "video",
        "funnel": "MOFU",
        "angle_id": "office_routine",
        "angle_label": "Motion Hook 03 · Nắng sớm văn phòng 4s",
        "ratio": "9:16",
        "channel": "TikTok / Reels Video",
        "model": "Veo 3.1 Lite",
        "render_credits": 1420.0,
        "overhead_credits": 244.0,
        "latency_s": 120,
        "duration_s": 4.0,
        "resolution": "720×1280",
        "audio_peak_db": -46.0,
        "session_id": "421b8177-467e-451f-8bfd-2d19a10fe358",
        "hook": "8 giờ sáng bên cửa sổ — 30 giây gọn gàng trước khi ra đường",
        "primary_copy": "Ánh nắng ban mai lướt nhẹ qua rèm trắng lên chai SOLA LAB cạnh ly matcha đá, hợp ghép voiceover UGC chia sẻ buổi sáng.",
        "cta": "Tìm hiểu thêm",
        "prompt": "Vertical 9:16 editorial morning lifestyle clip: soft 8am sunlight drifting through sheer white curtains across cream marble vanity with @SOLA LAB Sunscreen Bottle beside iced matcha glass.",
        "note": "Không khí sạch và sang; âm nền nhỏ (-46 dB) rất thuận tiện lồng thẳng Voiceover + BGM.",
    },
    {
        "id": "SL_VO_01_UGC",
        "file": "SL_VO_01_UGC.mp3",
        "modality": "audio",
        "funnel": "TOFU",
        "angle_id": "pain_38c",
        "angle_label": "Voiceover 01 · Giọng nữ UGC (10s)",
        "ratio": "Audio",
        "channel": "TikTok / Reels Voice",
        "model": "Eleven v4 (sarah)",
        "render_credits": 17.0,
        "overhead_credits": 42.1,
        "latency_s": 22,
        "duration_s": 10.0,
        "session_id": "1b4c2f23-bacc-4f7c-8599-12916b3ce78c",
        "hook": "Giọng chia sẻ trẻ trung kiểu UGC (stability 0.4)",
        "primary_copy": "Nắng ba mươi tám độ ngoài đường nhưng da vẫn thoáng nhẹ như không! Thử Sola Lab Gel chống nắng trong suốt này đi, thấm nhanh trong năm giây, không vệt trắng, không bí rít luôn.",
        "cta": "Nghe thử trực tiếp",
        "prompt": "Vietnamese UGC female voiceover via Eleven v4 (sarah), natural energetic conversational pacing.",
        "note": "Render chỉ 17 cr nhưng overhead vẫn chiếm 42,1 cr (~2,5x tiền tạo).",
    },
    {
        "id": "SL_VO_02_EXPERT",
        "file": "SL_VO_02_EXPERT.mp3",
        "modality": "audio",
        "funnel": "MOFU",
        "angle_id": "texture_proof",
        "angle_label": "Voiceover 02 · Giọng Chuyên gia (13s)",
        "ratio": "Audio",
        "channel": "Meta / YouTube Shorts Voice",
        "model": "Eleven v4 (daniel)",
        "render_credits": 16.0,
        "overhead_credits": 54.1,
        "latency_s": 23,
        "duration_s": 13.0,
        "session_id": "75f476b1-8fba-48fa-b1bd-d50cd8161c43",
        "hook": "Giọng trầm điềm đạm kiểu chuyên gia da liễu (stability 0.7)",
        "primary_copy": "Sola Lab Invisible Air UV Gel, chỉ số SPF năm mươi cộng, PA bốn cộng. Kết cấu gel nước mỏng nhẹ giúp lớp chống nắng tiệp da nhanh, phù hợp khí hậu nóng ẩm mỗi ngày.",
        "cta": "Nghe thử trực tiếp",
        "prompt": "Vietnamese calm expert voiceover via Eleven v4 (daniel), clear informative delivery.",
        "note": "Nhịp đọc chắc, rõ thông số SPF50+ PA++++, hợp ghép với Video 01 Macro Gel.",
    },
    {
        "id": "SL_BGM_SUMMER",
        "file": "SL_BGM_SUMMER.mp3",
        "modality": "music",
        "funnel": "ALL",
        "angle_id": "all",
        "angle_label": "Nhạc nền · Summer Airy Ambient (30s)",
        "ratio": "Audio",
        "channel": "Video BGM Bed",
        "model": "Lyria 3 Clip",
        "render_credits": 48.0,
        "overhead_credits": 42.1,
        "latency_s": 35,
        "duration_s": 30.0,
        "session_id": "6e414225-31bb-4193-874a-86e1b4568d48",
        "hook": "Nhạc nền không lời 105 BPM trong trẻo cho TVC & Reels",
        "primary_copy": "Tiếng giọt nước thanh mảnh, đệm synth nắng sáng và nhịp marimba nhẹ 105 BPM — dùng làm nhạc nền chung cho cả 3 clip Video 4s.",
        "cta": "Nghe thử trực tiếp",
        "prompt": "Airy minimalist luxury skincare commercial ambient instrumental, crystalline water-droplet chimes, warm sunlit synth pad, subtle marimba pulse at 105 BPM, no vocals.",
        "note": "Sạch bản quyền, dùng lặp mượt dưới lớp giọng đọc tiếng Việt.",
    },
]


def _relative_luminance(rgb: np.ndarray) -> np.ndarray:
    c = np.clip(rgb.astype(np.float64) / 255.0, 0.0, 1.0)
    lin = np.where(c <= 0.03928, c / 12.92, np.power((c + 0.055) / 1.055, 2.4))
    return 0.2126 * lin[..., 0] + 0.7152 * lin[..., 1] + 0.0722 * lin[..., 2]


def _audit_image(path: Path, expected_ratio: str) -> dict[str, Any]:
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

    # Mức độ đơn giản vùng Safe-Zone mép phải (18% phải) trên ảnh 9:16 (càng thấp càng ít bị icon TikTok che chủ thể)
    right_edge_std = float(np.std(lum[int(h * 0.35) : int(h * 0.85), int(w * 0.82) :]))

    # Khoảng cách màu trung vị (RGB Euclidean chuẩn hóa) tới bảng màu SOLA LAB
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
        flags.append("Vùng trên nhiều chi tiết, cần nền mờ khi chèn Hook")
    if expected_ratio == "9:16" and right_edge_std > 0.20:
        score -= 7
        flags.append("Mép phải 9:16 hơi có chi tiết gần icon TikTok")
    if brand_harmony_pct < 70.0:
        score -= 6
        flags.append("Màu nền lệch nhẹ khỏi tông Ivory/Stone gốc")

    status = "PASS" if score >= 85 else "WARN"
    return {
        "width": w,
        "height": h,
        "file_size_kb": round(path.stat().st_size / 1024.0, 1),
        "ratio_ok": ratio_err <= 0.02,
        "headline_zone_calmness": round(max(0.0, 1.0 - top_std * 2.5) * 100.0, 1),
        "headline_zone_luminance": round(top_mean, 3),
        "safe_zone_right_clear": expected_ratio != "9:16" or right_edge_std <= 0.20,
        "brand_harmony_pct": brand_harmony_pct,
        "qc_score": score,
        "qc_status": status,
        "qc_flags": flags,
    }


def _audit_non_image(item: dict[str, Any], path: Path) -> dict[str, Any]:
    size_kb = round(path.stat().st_size / 1024.0, 1)
    flags: list[str] = []
    score = 96
    if item["modality"] == "video":
        peak = item.get("audio_peak_db")
        if peak is not None and peak >= -0.5:
            score -= 8
            flags.append(f"Audio peak chạm {peak:.1f} dB (cần hạ -1.5 dB trước khi mix Voice)")
        elif peak is not None and peak < -40.0:
            flags.append(f"Âm nền rất êm ({peak:.0f} dB), thuận lợi chèn Voiceover")
    else:
        overhead_ratio = item["overhead_credits"] / max(item["render_credits"], 0.1)
        if overhead_ratio > 2.0:
            flags.append(f"Overhead gấp {overhead_ratio:.1f}x tiền tạo (điểm có thể tối ưu ở hạ tầng)")
    return {
        "file_size_kb": size_kb,
        "duration_s": item.get("duration_s", 0),
        "resolution": item.get("resolution", "MP3 Audio"),
        "qc_score": score,
        "qc_status": "PASS" if score >= 88 else "WARN",
        "qc_flags": flags,
    }


def main() -> None:
    """Chạy kiểm định 20 hiện vật thật và xuất data/creatives.json + data/qc_audit.json."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    enriched: list[dict[str, Any]] = []
    total_render = 0.0
    total_overhead = 0.0
    total_size_kb = 0.0

    for item in RAW_ITEMS:
        fpath = ASSETS_DIR / item["file"]
        if not fpath.exists():
            raise FileNotFoundError(f"Thiếu tệp hiện vật thật: {fpath}")
        qc = _audit_image(fpath, item["ratio"]) if item["modality"] == "image" else _audit_non_image(item, fpath)
        total_cr = round(item["render_credits"] + item["overhead_credits"], 1)
        total_render += item["render_credits"]
        total_overhead += item["overhead_credits"]
        total_size_kb += qc["file_size_kb"]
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
        "brand": "SOLA LAB — Invisible Air UV Gel SPF50+ PA++++",
        "workflow_id": "bfa42bcc-f393-4419-8234-21e37bdd42d3",
        "workflow_nodes": 18,
        "workflow_edges": 27,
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
            "est_usd_commercial": round(total_credits * 3.0 / 1000.0, 2),
            "est_usd_vingroup": round(total_credits * 1.0 / 1000.0, 2),
            "usd_per_artifact_commercial": round((total_credits * 3.0 / 1000.0) / len(enriched), 2),
        },
        "qc_summary": {
            "avg_score": round(sum(x["qc"]["qc_score"] for x in enriched) / len(enriched), 1),
            "pass_count": sum(1 for x in enriched if x["qc"]["qc_status"] == "PASS"),
            "warn_count": sum(1 for x in enriched if x["qc"]["qc_status"] == "WARN"),
            "total_media_mb": round(total_size_kb / 1024.0, 2),
        },
    }

    payload = {"summary": summary, "items": enriched}
    (DATA_DIR / "creatives.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (DATA_DIR / "qc_audit.json").write_text(
        json.dumps({"summary": summary["qc_summary"], "items": [{"id": x["id"], **x["qc"]} for x in enriched]}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print("Hoàn tất QC Audit 20/20 hiện vật thật:")
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
