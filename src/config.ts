/** Cấu hình chung và danh mục điều hướng cho Playbook ngày 1 (rom&nd v2). */

export interface NavItem {
  label: string;
  href: string;
  icon: "home" | "palette" | "workflow" | "shield" | "grid" | "book";
  summary: string;
}

export const SITE_CONFIG = {
  title: "rom&nd The Juicy Lasting Tint (Playbook ngày 1)",
  shortTitle: "Playbook ngày 1",
  brand: "rom&nd",
  productLine: "The Juicy Lasting Tint",
  skuVersion: "Renewed 3,5 g",
  description:
    "Hệ thống đặc tả kỹ thuật và kiểm chứng thực tế quy trình quảng cáo Fail-Closed cho dòng son rom&nd The Juicy Lasting Tint bản Renewed 3,5 g trên Vita Dream.",
  author: "Lê Sông Thao (AI Thực chiến VinUni & Vingroup Khóa 5)",
  lang: "vi",
  statusLabel: "Đã kiểm chứng Run 3 đến Run 5 trên Vita Dream",
  batchStatusLabel: "Lô 36 kịch bản chờ ảnh RAW chuẩn D65",
  repoBasePath: "/vita-dream-skincare-playbook",
} as const;

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Tổng quan",
    href: "/",
    icon: "home",
    summary: "Bức tranh kiến trúc, đối chiếu vỏ 3,5 g và nhật ký chạy thực tế trên Vita Dream.",
  },
  {
    label: "Bảng màu",
    href: "/shades/",
    icon: "palette",
    summary: "Hồ sơ 3 màu trọng tâm, mã vạch GS1, ảnh studio chuẩn và thông số L*a*b*.",
  },
  {
    label: "Sơ đồ luồng",
    href: "/workflow/",
    icon: "workflow",
    summary: "Đồ thị 26 bước, 36 liên kết tương tác trực tiếp và bảng 6 tiêu chí hậu kiểm.",
  },
  {
    label: "Phòng kiểm định",
    href: "/lab/",
    icon: "shield",
    summary: "Rà tự động 16 quy tắc Luật Quảng cáo VN và mô phỏng vùng an toàn 4 kênh.",
  },
  {
    label: "Thư viện 36 mẫu",
    href: "/library/",
    icon: "grid",
    summary: "Tra cứu ma trận 36 kịch bản theo màu, góc tiếp cận, kênh và xuất CSV 28 cột.",
  },
  {
    label: "Tài liệu gốc",
    href: "/playbook/",
    icon: "book",
    summary: "Toàn văn Playbook v2, quy chuẩn chụp ảnh D65, kiểm kê SHA-256 và giấy phép MIT.",
  },
];

export const STAGE_DEFS = [
  {
    id: "stage-1",
    index: "01",
    label: "Đầu vào chuẩn hóa SKU",
    shortLabel: "1. Đầu vào",
    description: "Khóa phiên bản Renewed 3,5 g, ảnh thỏi son, ảnh thử màu và khung vùng an toàn.",
    nodeIds: ["ask-sku-brief", "media-packshot", "media-swatch", "media-logo-safezone"],
  },
  {
    id: "stage-2",
    index: "02",
    label: "Chiến lược và tiền kiểm",
    shortLabel: "2. Tiền kiểm",
    description: "Lập kế hoạch 4 góc tiếp cận và quét 16 quy tắc pháp lý trước khi tạo tài sản.",
    nodeIds: ["text-strategy", "text-pregen-audit", "if-pregen-pass", "agent-copy-rework"],
  },
  {
    id: "stage-3",
    index: "03",
    label: "Sinh tài sản đa định dạng",
    shortLabel: "3. Sinh tài sản",
    description: "Chỉ mở qua nhánh đạt cổng; khóa dáng thỏi son, lặp ảnh Shopee 1:1 và khung dọc 9:16.",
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
    label: "Cổng hậu kiểm và ngắt mạch",
    shortLabel: "4. Cổng QC",
    description: "Đo sai lệch màu ΔE00, kiểm chữ rom&nd, vùng an toàn và giới hạn tối đa 2 lần sửa.",
    nodeIds: ["agent-qc-gate", "if-qc-pass", "agent-hitl"],
  },
  {
    id: "stage-5",
    index: "05",
    label: "Đóng gói bàn giao",
    shortLabel: "5. Bàn giao",
    description: "Đặt tên tệp chuẩn quy ước, gắn nhãn minh bạch AI và xuất bảng manifest 28 cột.",
    nodeIds: ["agent-handover", "text-manifest-csv"],
  },
] as const;

export const V1_TO_V2_DIFF = [
  {
    topic: "Quy mô và cấu trúc đồ thị",
    v1: "18 bước và 27 cạnh (bản gốc); 23 bước và 31 cạnh (bản nháp sửa)",
    v2: "26 bước và 36 liên kết khớp luật vòng lặp Vita Dream, đủ 10 loại bước, không có chu trình",
  },
  {
    topic: "Cổng tiền kiểm và nhánh giọng đọc",
    v1: "Cạnh 26 nối thẳng bước lập kế hoạch sang bước tạo giọng đọc, bỏ qua cổng kiểm duyệt",
    v2: "Bước giọng đọc chỉ nhận nhánh đạt từ cổng tiền kiểm, chặn triệt để đường đi tắt",
  },
  {
    topic: "Nhánh xử lý lỗi và ngắt mạch tự động",
    v1: "Thiếu nhánh rẽ khi trượt ở cổng điều kiện và không có cổng hậu kiểm sau khi tạo ảnh",
    v2: "Đủ nhánh trượt về bước sửa câu chữ và bước duyệt tay, giới hạn tối đa 2 lần thử lại",
  },
  {
    topic: "Tham chiếu dữ liệu giữa các bước",
    v1: "Bản gốc bỏ trống danh sách tham chiếu; bản nháp lệch cạnh nối trên nhóm bước ảnh và video",
    v2: "Các bước văn bản, ảnh, video khớp tham chiếu đầu vào; tác tử nhận dữ liệu qua thẻ gắn kết",
  },
  {
    topic: "Vòng lặp đa kênh và chuyển tỷ lệ",
    v1: "Bản gốc để rỗng vòng lặp; bản nháp có bước con đổi tỷ lệ trùng 9:16 sang 9:16 dư thừa",
    v2: "Tách rõ vòng lặp ảnh bìa Shopee 1:1 và vòng lặp mở rộng khung 4:5 hoặc 1:1 sang 9:16",
  },
  {
    topic: "Đồng bộ thông số video và câu lệnh",
    v1: "Xung đột cấu hình: câu lệnh ghi dọc 9:16 dài 4 giây nhưng thông số bước để ngang 16:9 dài 6 giây",
    v2: "Cả hai bước video thống nhất 9:16, 4 giây, chọn mô hình Veo 3.1 Lite 1080p tắt âm nền",
  },
  {
    topic: "Đo lường màu sắc và quy chuẩn sàn",
    v1: "Chỉ đo khoảng cách màu RGB đơn giản, không kiểm tra chữ thương hiệu hay dung lượng tệp",
    v2: "Đo CIEDE2000 ΔE00 chuẩn D65, kiểm tra ký tự & trong rom&nd, khung vùng cấm và giới hạn 2048 KB",
  },
  {
    topic: "Tính minh bạch của số liệu chạy thực",
    v1: "20 tệp rời không gắn nhật ký lượt chạy, tổng credit 13.516,5 chỉ ghi nhận thủ công",
    v2: "Lưu nhật ký thực nghiệm Run 3 đến Run 5 trên Vita Dream, tách bạch với lô 36 mẫu chờ ảnh RAW",
  },
] as const;
