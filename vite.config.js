import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// El service worker (public/sw.js) y el manifiesto (public/manifest.webmanifest)
// se copian tal cual a la carpeta dist; no se necesita ningún plugin extra.
export default defineConfig({
  plugins: [react()],
  build: { target: 'es2020', sourcemap: false }
})
