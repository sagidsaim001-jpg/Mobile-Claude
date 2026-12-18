import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.join(appDir, "mobile"),
  base: "./",
  plugins: [react()],
  build: {
    outDir: path.join(appDir, "../android/app/src/main/assets/mobile"),
    emptyOutDir: true,
    sourcemap: false,
    target: "es2020",
  },
});
