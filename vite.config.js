import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub repo 名稱是 chessAPP，GitHub Pages 的網址在 /chessAPP/ 底下
export default defineConfig({
  plugins: [react()],
  base: '/chessAPP/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.js', 'scripts/**/*.test.mjs'],
  },
})
