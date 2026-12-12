/**
 * Static, server-less build of the catalog for publishing as a Claude artifact.
 *
 *   npx vite build --config artifact/vite.config.ts
 *
 * Emits dist/artifact/{index.html,app.js,app.css}. The regular vinext build
 * (Cloudflare Worker + SSR) is untouched; this only bundles the client page.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const here = import.meta.dirname;

function emitIndexHtml(): Plugin {
  return {
    name: "artifact-index-html",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "index.html",
        source: readFileSync(resolve(here, "index.html"), "utf8"),
      });
    },
  };
}

export default defineConfig({
  root: resolve(here, ".."),
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [react(), emitIndexHtml()],
  build: {
    outDir: "dist/artifact",
    emptyOutDir: true,
    lib: {
      entry: resolve(here, "main.tsx"),
      name: "NimbusArtifact",
      formats: ["iife"],
      fileName: () => "app.js",
      cssFileName: "app",
    },
  },
});
