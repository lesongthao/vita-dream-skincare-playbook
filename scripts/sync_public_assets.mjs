/**
 * Đồng bộ dữ liệu gốc (Single Source of Truth) từ `assets/romand/`, `data/romand/`
 * và hai đồ thị đối chiếu v1 (`sola-lab-*.json`) vào `public/` trước khi dev/build.
 * Thư mục đích được đưa vào `.gitignore` để tránh nhân đôi dữ liệu trong Git.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const syncDirs = [
  { from: "assets/romand", to: "public/assets/romand" },
  { from: "data/romand", to: "public/data/romand" },
];

const syncFiles = [
  { from: "assets/sola-lab-master-dag.json", to: "public/assets/sola-lab-master-dag.json" },
  { from: "assets/sola-lab-revised-draft.json", to: "public/assets/sola-lab-revised-draft.json" },
];

function copyDirClean(srcRel, destRel) {
  const srcAbs = path.join(rootDir, srcRel);
  const destAbs = path.join(rootDir, destRel);
  if (!fs.existsSync(srcAbs)) {
    throw new Error(`Thiếu thư mục nguồn bắt buộc: ${srcRel}`);
  }
  fs.rmSync(destAbs, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(destAbs), { recursive: true });
  fs.cpSync(srcAbs, destAbs, { recursive: true });
  console.log(`[sync] ${srcRel} -> ${destRel}`);
}

function copyFileExact(srcRel, destRel) {
  const srcAbs = path.join(rootDir, srcRel);
  const destAbs = path.join(rootDir, destRel);
  if (!fs.existsSync(srcAbs)) {
    console.warn(`[sync] Bỏ qua tệp không tồn tại: ${srcRel}`);
    return;
  }
  fs.mkdirSync(path.dirname(destAbs), { recursive: true });
  fs.copyFileSync(srcAbs, destAbs);
  console.log(`[sync] ${srcRel} -> ${destRel}`);
}

for (const entry of syncDirs) {
  copyDirClean(entry.from, entry.to);
}

for (const file of syncFiles) {
  copyFileExact(file.from, file.to);
}
