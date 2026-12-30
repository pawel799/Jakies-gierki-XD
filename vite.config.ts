import { defineConfig } from "vite";

// Dwie strony: index.html to telewizor, pad.html to telefon.
// Przeglądarki w telewizorach są stare (Tizen 2022 to Chrome 85), stąd niski target. Brakujące metody: src/stare.ts.
export default defineConfig({
  build: { target: ["chrome79", "safari14"], rollupOptions: { input: ["index.html", "pad.html"] } },
});
