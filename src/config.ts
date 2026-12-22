/** Cấu hình chung và danh mục điều hướng cho Playbook Ngày 1 (rom&nd v2). */

export interface NavItem {
  label: string;
  href: string;
  shortLabel?: string;
}

export const SITE_CONFIG = {
  title: "rom&nd · Playbook Ngày 1",
  shortTitle: "Playbook Ngày 1",
  brand: "rom&nd",
  productLine: "The Juicy Lasting Tint",
  skuVersion: "Renewed 3,5 g",
  description:
    "Đặc tả kỹ thuật v2 (Beauty Editorial Playbook) cho nhà máy quảng cáo Fail-Closed dòng rom&nd The Juicy Lasting Tint bản Renewed 3,5 g trên Vita Dream.",
  author: "Lê Sông Thao · AI Thực chiến VinUni & Vingroup (Khóa 5)",
  lang: "vi",
  status: "TESTED_ON_VITA · QC_FAIL_TO_HITL",
  repoBasePath: "/vita-dream-skincare-playbook",
} as const;

export const NAV_ITEMS: NavItem[] = [
  { label: "Tổng quan", href: "/" },
  { label: "Bảng màu", href: "/shades/" },
  { label: "Workflow", href: "/workflow/" },
  { label: "Rà tuân thủ", href: "/lab/" },
  { label: "Thư viện", href: "/library/" },
  { label: "Tài liệu", href: "/playbook/" },
];

export const STAGE_DEFS = [
  {
    id: "stage-1",
    index: "01",
    label: "Đầu vào SKU Truth Pack",
    shortLabel: "1. Đầu vào",
    description: "Khóa thông số renewed_3.5g, packshot, swatch và khung Safe-Zone.",
    nodeIds: ["ask-sku-brief", "media-packshot", "media-swatch", "media-logo-safezone"],
  },
  {
    id: "stage-2",
    index: "02",
    label: "Chiến lược & Tiền kiểm",
    shortLabel: "2. Tiền kiểm",
    description: "Lập ma trận 4 góc phễu, quét 16 rule pháp lý trước khi sinh tài sản.",
    nodeIds: ["text-strategy", "text-pregen-audit", "if-pregen-pass", "agent-copy-rework"],
  },
  {
    id: "stage-3",
    index: "03",
    label: "Sinh tài sản đa định dạng",
    shortLabel: "3. Sinh tài sản",
    description: "Chỉ kích hoạt qua nhánh then; khóa pixel sản phẩm, lặp Shopee 1:1 & Safe-Zone 9:16.",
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
    label: "Cổng QC & Circuit Breaker",
    shortLabel: "4. Cổng QC",
    description: "Đo ΔE00 D65, OCR rom&nd, Safe-Zone, giới hạn retry tối đa 2 lần.",
    nodeIds: ["agent-qc-gate", "if-qc-pass", "agent-hitl"],
  },
  {
    id: "stage-5",
    index: "05",
    label: "Bàn giao Media Buying",
    shortLabel: "5. Bàn giao",
    description: "Gán tên tệp chuẩn, cờ ai_disclosure/disclaimer và xuất manifest 28 cột.",
    nodeIds: ["agent-handover", "text-manifest-csv"],
  },
] as const;

export const V1_TO_V2_DIFF = [
  {
    topic: "Quy mô & cấu trúc đồ thị",
    v1: "18 node / 27 cạnh (master); 23 node / 31 cạnh (revised draft)",
    v2: "26 node / 36 cạnh (khớp luật vòng lặp Vita Dream), đủ 10 loại node, 0 chu trình",
  },
  {
    topic: "Cổng Pre-Gen & nhánh speech-vo",
    v1: "edge-26 nối thẳng text-1 → speech-1, lách qua cổng if-1",
    v2: "speech-vo chỉ nhận duy nhất nhánh then từ if-pregen-pass (0 đường lách)",
  },
  {
    topic: "Nhánh else & Circuit Breaker",
    v1: "0 cạnh port=\"else\" ở if-1; thiếu cổng kiểm định sau render",
    v2: "Đủ else → agent-copy-rework và else → agent-hitl (max_auto_retries = 2 qua prompt; UI chưa có trường maxRetries riêng)",
  },
  {
    topic: "Khớp refs 1-1 & @mention",
    v1: "Master để rỗng refs; revised lệch cạnh trên image-1..4, video-1..2",
    v2: "Node text/image/video/music khớp refs (không trỏ node if); agent nhận dữ liệu qua chip @mention không cần thêm cạnh",
  },
  {
    topic: "Vòng lặp foreach & tỉ lệ",
    v1: "Master để rỗng foreach; revised chứa node vô nghĩa 9:16 → 9:16",
    v2: "2 nhóm compound foreach-shopee-cover (1:1) & foreach-vertical-safezone (4:5/1:1 → 9:16)",
  },
  {
    topic: "Đồng bộ video config/prompt",
    v1: "Xung đột: prompt ghi 9:16 / 4s nhưng config ghi 16:9 / 6s",
    v2: "video-swatch-4s & video-texture-4s thống nhất 9:16, 4s ở cả config và prompt",
  },
  {
    topic: "Tiêu chí đo màu & QC",
    v1: "RGB Euclidean đơn giản, không OCR logo, không kiểm giới hạn Shopee",
    v2: "CIEDE2000 ΔE00 D65 (≤1,5 PASS / 1,5–2,5 WARN / >2,5 FAIL), OCR giữ '&', Shopee ≤2048 KB",
  },
  {
    topic: "Trung thực dữ liệu & credit",
    v1: "20 tệp rời không log run, credit 13.516,5 khai báo thủ công",
    v2: "Kiểm chứng thật Run 3–5 trên Vita Dream (Pre-Gen PASS, QC FAIL → HITL); lô 36 slot chuẩn D65 vẫn giữ PENDING_VITA_RUN",
  },
] as const;
