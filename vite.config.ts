import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 多入口：
//   index.html  —— 英文主页面（纯静态，SEO/GEO 抓取目标，不加载 JS）
//   zh.html     —— 中文主页面（纯静态，同上，与英文页以 hreflang 互链）
//   legacy.html —— 原 Vue SPA（交互版，noindex）
export default defineConfig({
  plugins: [vue()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        zh: fileURLToPath(new URL('./zh.html', import.meta.url)),
        legacy: fileURLToPath(new URL('./legacy.html', import.meta.url)),
      },
    },
  },
})
