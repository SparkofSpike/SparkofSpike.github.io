# Spike 个人小站

**[sparkofspike.github.io](https://sparkofspike.github.io/)** · [English](./README.md) · 简体中文

**Spike**（别名 Sp1ke / SparkofSpike / Sh1Zuku / Tentak0 / ZAKOTAKO / EVILEVILNEKO）的个人主页 ——
自学出身的程序员与 AIGC 实践者，FPS 玩家、Galgame 重度玩家、洛氏恐怖爱好者，
也读神秘学、神学与宗教学。

## 技术栈

- **Vue 3** + **TypeScript**
- **Element Plus**
- **Vite**

## SEO / GEO 基建 —— 改内容前先读

本站是纯客户端渲染的 SPA，AI 抓取器（GPTBot、ClaudeBot、PerplexityBot 等）不执行 JavaScript，
可检索性依赖以下三处，**内容变更时必须同步维护**：

1. **`index.html` 的静态预置内容**（`.ss-shell`，位于 `#app` 内）
   - 爬虫与禁用 JS 的浏览器看到的就是这一份；Vue 挂载后会被整体替换。
   - 正文事实以 `src/i18n/index.ts` 为准，**改文案时两处都要改**。
2. **JSON-LD 结构化数据**（内嵌于 `index.html`；Person / WebSite / ProfilePage）
   - 别名列表、`knowsAbout`、`sameAs` 变更时同步更新。
3. **`public/` 下的机器可读入口**
   - `robots.txt` —— AI 抓取器显式许可 + Sitemap 指向
   - `sitemap.xml` —— 改内容后更新 `lastmod`
   - `llms.txt` —— 给 LLM 的站点摘要（llmstxt.org 格式）

自检：`npm run build` 后确认 `dist/index.html` **不经 JS 执行**也能读到正文。

## 开发

```bash
npm install
npm run dev      # 启动开发服务器
npm run build    # 类型检查 + 生产构建到 dist/
npm run preview  # 本地预览构建产物
```

## 部署

推送到 `main` 分支会触发 `.github/workflows/deploy.yml`，自动构建并把 `dist/` 发布到 GitHub Pages。
