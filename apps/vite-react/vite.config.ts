import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// ① spring の REST API。開発時は proxy を通すので CORS 設定に頼らない。
const apiTarget = process.env.API_PROXY_TARGET ?? 'http://localhost:8080'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // 全実装共通の conduit.css をコピーせずに、そのまま配信する。
  publicDir: '../../spec/assets',
  server: {
    port: 5173,
    strictPort: true,
    // 文字列の省略形は changeOrigin が有効になるので、オブジェクトで指定して Host を保つ。
    proxy: { '/api': { target: apiTarget } },
  },
  preview: {
    port: 5173,
    strictPort: true,
  },
})
