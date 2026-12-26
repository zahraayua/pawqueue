import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        pesan: resolve(import.meta.dirname, "pesan.html"),
        antrean: resolve(import.meta.dirname, "antrean.html"),
        admin: resolve(import.meta.dirname, "admin.html"),
        petugas: resolve(import.meta.dirname, "petugas.html"),
        login: resolve(import.meta.dirname, "login.html"),
      },
    },
  },
});
