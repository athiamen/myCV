import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // relative base: the site works at https://<user>.github.io/<repo>/ (GitHub Pages)
  // as well as at the root of any other host, without configuration.
  base: './',
  build: {
    chunkSizeWarningLimit: 1600,
  },
})
