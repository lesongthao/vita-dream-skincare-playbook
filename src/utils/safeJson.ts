/**
 * Mã hóa JSON an toàn để nhúng vào thẻ `<script type="application/json">`.
 * Thoát các ký tự HTML nhạy cảm (`<`, `>`, `&`) theo khuyến nghị OWASP và thoát Unicode
 * cho dấu gạch dài / dấu chấm giữa để giữ nguyên giá trị khi `JSON.parse()` mà không làm
 * bẩn mã nguồn HTML tĩnh.
 */
export function toSafeJsonScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2014/g, "\\u2014")
    .replace(/\u2013/g, "\\u2013")
    .replace(/\u00b7/g, "\\u00b7")
    .replace(/\u2022/g, "\\u2022");
}
