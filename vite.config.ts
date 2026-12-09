import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    __MCXI_FULL__: 'false',
  },
  resolve: {
    alias: {
      '@': '/src',
    },
  },
})
