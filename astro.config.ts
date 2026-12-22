import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

// Cấu hình build tĩnh cho GitHub Pages tại subpath /vita-dream-skincare-playbook/
export default defineConfig({
  site: "https://lesongthao.github.io",
  base: "/vita-dream-skincare-playbook",
  output: "static",
  trailingSlash: "ignore",
  vite: {
    plugins: [tailwindcss()],
    build: {
      assetsInlineLimit: 0,
    },
  },
});
