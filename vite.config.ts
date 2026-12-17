import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

const gatewayProxyTarget =
  process.env.VITE_GATEWAY_PROXY_TARGET ||
  process.env.VITE_GATEWAY_HTTP_URL ||
  'http://localhost:3001'

export default defineConfig({
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],

  // 可选：开发时用同源代理转发到 ai-future-city 网关，避免跨域（网关已 CORS，直连也可）
  server: {
    proxy: {
      '/api': { target: gatewayProxyTarget, changeOrigin: true },
      '/healthz': { target: gatewayProxyTarget, changeOrigin: true },
      '/ws': { target: gatewayProxyTarget, ws: true },
    },
  },
})
