import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// 多入口：
//   index.html                                   英文主页面（纯静态，不加载 JS）
//   zh.html                                      中文主页面（纯静态）
//   blog/index.html                              博客索引（英文）
//   blog/zh.html                                 博客索引（中文）
//   blog/localization-and-codewhale.html         文章：我，汉化与 CodeWhale（中文）
//   blog/localization-and-codewhale-en.html      文章：Me, Localization, and CodeWhale（英文）
//   legacy.html                                  原 Vue SPA（交互版，noindex）
export default defineConfig({
  plugins: [vue()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        zh: fileURLToPath(new URL('./zh.html', import.meta.url)),
        blog: fileURLToPath(new URL('./blog/index.html', import.meta.url)),
        blogZh: fileURLToPath(new URL('./blog/zh.html', import.meta.url)),
        postZh: fileURLToPath(new URL('./blog/localization-and-codewhale.html', import.meta.url)),
        postEn: fileURLToPath(new URL('./blog/localization-and-codewhale-en.html', import.meta.url)),
        legacy: fileURLToPath(new URL('./legacy.html', import.meta.url)),
      },
    },
  },
})
