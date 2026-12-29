import { defineConfig } from "vite";

// Dwie strony: index.html to telewizor, pad.html to telefon.
export default defineConfig({
  build: { target: "es2022", rollupOptions: { input: ["index.html", "pad.html"] } },
});
