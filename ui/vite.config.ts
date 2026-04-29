import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/**
 * Vite plugin that strips the `crossorigin` attribute from <script> tags.
 * Sandboxed iframes (M365 Copilot, ChatGPT) have a null origin, so the
 * crossorigin attribute triggers CORS failures on inline scripts.
 */
function stripCrossorigin(): Plugin {
  return {
    name: "strip-crossorigin",
    enforce: "post",
    transformIndexHtml(html) {
      return html.replace(/<script([^>]*)\s+crossorigin(?:="[^"]*")?/g, "<script$1");
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), stripCrossorigin(), viteSingleFile()],
  build: {
    target: "esnext",
    assetsInlineLimit: 100000000, 
    chunkSizeWarningLimit: 100000000,
    cssCodeSplit: false,
    outDir: 'dist',
  }
})
