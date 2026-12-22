/** Cấu hình chung và danh mục điều hướng cho Playbook ngày 1 (rom&nd v2). */

export interface NavItem {
  label: string;
  href: string;
  icon: "home" | "palette" | "workflow" | "shield" | "grid" | "book";
  summary: string;
}

export const SITE_CONFIG = {
  title: "rom&nd The Juicy Lasting Tint (Playbook ngày 1)",
  shortTitle: "Playbook 3,5 g",
  brand: "rom&nd",
  productLine: "The Juicy Lasting Tint",
  skuVersion: "Renewed 3,5 g",
  description:
    "Đặc tả kỹ thuật và log chạy thực tế quy trình quảng cáo chặn lỗi cho rom&nd The Juicy Lasting Tint bản Renewed 3,5 g trên Vita Dream.",
  author: "Lê Sông Thao (AI Thực chiến VinUni & Vingroup Khóa 5)",
  lang: "vi",
  statusLabel: "Đã chạy Run 3 đến Run 5 trên Vita Dream",
  batchStatusLabel: "Lô 36 mẫu chờ ảnh RAW D65",
  repoBasePath: "/vita-dream-skincare-playbook",
} as const;

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Tổng quan",
    href: "/",
    icon: "home",
    summary: "Kiến trúc, đối chiếu vỏ 3,5 g và log chạy thật.",
  },
  {
    label: "Bảng màu",
    href: "/shades/",
    icon: "palette",
    summary: "3 màu chủ lực, mã GS1, giá và ảnh D65.",
  },
  {
    label: "Sơ đồ",
    href: "/workflow/",
    icon: "workflow",
    summary: "Đồ thị 26 bước và 6 tiêu chí QC Lượt 5.",
  },
  {
    label: "Kiểm định",
    href: "/lab/",
    icon: "shield",
    summary: "16 quy tắc quảng cáo và vùng an toàn 4 kênh.",
  },
  {
    label: "Thư viện",
    href: "/library/",
    icon: "grid",
    summary: "36 kịch bản mẫu và xuất CSV 28 cột.",
  },
  {
    label: "Tài liệu",
    href: "/playbook/",
    icon: "book",
    summary: "Playbook v2, chuẩn D65 và giấy phép MIT.",
  },
];

export const STAGE_DEFS = [
  {
    id: "stage-1",
    index: "01",
    label: "Đầu vào SKU",
    shortLabel: "1. Đầu vào",
    description: "Khóa bản Renewed 3,5 g, ảnh mẫu và khung an toàn.",
    nodeIds: ["ask-sku-brief", "media-packshot", "media-swatch", "media-logo-safezone"],
  },
  {
    id: "stage-2",
    index: "02",
    label: "Tiền kiểm",
    shortLabel: "2. Tiền kiểm",
    description: "Quét 16 quy tắc pháp lý trước khi tạo tài sản.",
    nodeIds: ["text-strategy", "text-pregen-audit", "if-pregen-pass", "agent-copy-rework"],
  },
  {
    id: "stage-3",
    index: "03",
    label: "Sinh tài sản",
    shortLabel: "3. Sinh tài sản",
    description: "Tạo ảnh, video 9:16, giọng đọc và nhạc nền.",
    nodeIds: [
      "image-swatch-4x5",
      "image-texture-1x1",
      "image-routine-4x5",
      "foreach-shopee-cover",
      "image-shopee-1x1",
      "foreach-vertical-safezone",
      "image-sz-swatch-9x16",
      "image-sz-texture-9x16",
      "image-sz-routine-9x16",
      "video-swatch-4s",
      "video-texture-4s",
      "speech-vo",
      "music-bgm",
    ],
  },
  {
    id: "stage-4",
    index: "04",
    label: "Cổng QC",
    shortLabel: "4. Cổng QC",
    description: "Đo ΔE00, vùng an toàn, logo và duyệt tay.",
    nodeIds: ["agent-qc-gate", "if-qc-pass", "agent-hitl"],
  },
  {
    id: "stage-5",
    index: "05",
    label: "Bàn giao",
    shortLabel: "5. Bàn giao",
    description: "Đặt tên chuẩn và xuất manifest 28 cột.",
    nodeIds: ["agent-handover", "text-manifest-csv"],
  },
] as const;

export const V1_TO_V2_DIFF = [
  {
    topic: "Cấu trúc đồ thị",
    v1: "18 bước / 27 cạnh (gốc); 23 / 31 (nháp)",
    v2: "26 bước / 36 cạnh, đủ 10 loại, không chu trình",
  },
  {
    topic: "Chặn đi tắt giọng đọc",
    v1: "Nối thẳng kế hoạch sang giọng đọc",
    v2: "Giọng đọc chỉ mở sau cổng tiền kiểm",
  },
  {
    topic: "Xử lý trượt cổng",
    v1: "Thiếu nhánh trượt, chưa có hậu kiểm",
    v2: "Rẽ về sửa câu chữ / duyệt tay, tối đa 2 lượt",
  },
  {
    topic: "Tham chiếu dữ liệu",
    v1: "Bỏ trống hoặc lệch cạnh ở bước ảnh, video",
    v2: "Khớp 1-1 cạnh nối và thẻ gắn kết tác tử",
  },
  {
    topic: "Vòng lặp đa kênh",
    v1: "Rỗng hoặc đổi tỷ lệ 9:16 sang 9:16 thừa",
    v2: "Tách riêng lặp Shopee 1:1 và dọc 9:16",
  },
  {
    topic: "Đồng bộ video",
    v1: "Lệnh ghi 9:16 4s nhưng cấu hình 16:9 6s",
    v2: "Thống nhất 9:16, 4s, Veo 3.1 Lite 1080p",
  },
  {
    topic: "Đo màu và chuẩn sàn",
    v1: "RGB đơn giản, thiếu kiểm tra logo, dung lượng",
    v2: "CIEDE2000 ΔE00 D65, chữ rom&nd, giới hạn 2048 KB",
  },
  {
    topic: "Log thực nghiệm",
    v1: "20 tệp rời, credit ghi tay",
    v2: "Lưu log Run 3 đến Run 5, tách rõ lô 36 mẫu",
  },
] as const;
