# Spike 个人小站

**[sparkofspike.github.io](https://sparkofspike.github.io/)** · [English](./README.md) · 简体中文

**Spike**（别名 Sp1ke / SparkofSpike / Sh1Zuku / Tentak0 / ZAKOTAKO / EVILEVILNEKO）的个人主页 ——
自学出身的开发者与 AIGC 实践者。AI 智能体长期记忆模块 **Brain4Agent**、Rust 原生视觉小说引擎
**RuStory**、AI 小说翻译工具 **Sh1Zuku_Translate** 的作者；CodeWhale 代码与中文文档贡献者。
也是 FPS 玩家、Galgame 重度玩家、洛氏恐怖爱好者，也读神秘学、神学与宗教学。

## 技术栈

- **Vue 3** + **TypeScript**
- **Element Plus**
- **Vite**

## 页面结构 —— 改内容前先读

本站有**三个页面**，其中两个是给爬虫看的：

1. **`index.html` —— 英文主页面（静态，不加载 JavaScript）**
   - 手写 HTML，全部文案为英文，不混中文。
   - 访问路径 `/`。右上角语言按钮指向 `/zh.html`。
2. **`zh.html` —— 中文主页面（静态，不加载 JavaScript）**
   - 手写 HTML，全部文案为中文，不混英文。
   - 访问路径 `/zh.html`。右上角语言按钮指回 `/`。
   - 两页用 `hreflang`（`en` / `zh-Hans` / `x-default`）互链，各自声明自己的 `canonical`，
     所以互不为重复内容。
3. **`legacy.html` —— 动画交互版（Vue SPA）**
   - 原版完整体验：星空背景、标签云、页内语言切换。
   - 标有 `noindex, follow` 与 `canonical` → `/`，不与静态主页争排名；入口在两个主页底部链接。
   - 它的文案在 `src/i18n/index.ts`。**无需与静态页保持一致** ——
     因为它不被索引，这里的内容差异不产生 SEO 代价。

**改文案就是改对应的静态 HTML 文件。**英文改 `index.html`，中文改 `zh.html`。
二者刻意独立：中文页是原生撰写，不是逐句翻译。

三个入口均在 `vite.config.ts` 的 `build.rollupOptions.input` 中声明。

## 共用样式

两个静态页共用 `public/site.css`，装饰只写一份。全部装饰是**零 JavaScript 的纯 CSS**：
星云光晕与三层星空画在 `body::before` / `body::after` 伪元素上，不增加 DOM 节点，
也不产生任何需要爬虫跳过的文本。

星空是内联 SVG data URI（3 层景深、169 个点），由 `scripts/gen-starfield.mjs`
注入到 `public/site.css`。重新生成：

```bash
npm run starfield
```

该脚本依赖两个 SVG 事实，均经实验验证 —— 改动它们会让星空静默消失：

- `r` 是**几何属性**且**不继承**。写在 `<g>` 上会让每个 `circle` 半径变 0。
  应改用 `stroke-width`，它是可继承的。
- 零长度子路径（`M x y`）**不渲染**。必须配一段极短线段（`h.01`），
  `stroke-linecap: round` 才会画出一个圆点。

文本可见性不依赖 CSS：入场动画只动 `transform`、从不动 `opacity`，
所以即使动画未执行，内容依旧可读。

## FAQ 折叠

FAQ 默认收起，用原生 `<details>` / `<summary>` 实现，**零 JavaScript**。展开/收起的符号是
CSS `::before` 的加号，展开时旋转 45° 变成叉，浏览器默认三角被隐藏。改动前需要知道两件事：

- **折叠时答案仍在 HTML 里。**`<details>` 收起只影响视觉，内容仍在 DOM 中，爬虫与 LLM 照样能读到。
  如果改用「CSS 隐藏 + 切 class」的做法，答案就会从可读文本中消失。
- **两页都同时输出 `FAQPage` JSON-LD**，因为 `<details>` 丢掉了原先 `<dl>/<dt>/<dd>` 所隐含的
  问答语义。改答案时，记得同步改对应的 `acceptedAnswer` 文本。

## 为什么贡献区不写数字

贡献区刻意**不列任何计数**。2026-12-10 的两次实测让数字变得不可靠，写上去弊大于利：

1. **CodeWhale 的 closed PR 大多是收割而非拒绝。**上游会把已关闭 PR 的提交以另一条分支重新
   落到 `main` —— 仓库里真的存在名为 `codex/v097-harvest-pr5318` 的分支；`#5086`、`#7134`、
   `#7219`、`#7323`、`#7689`、`#7691` 的内容都在 `main` 里，但这些 PR 从未被 merge。
   只数 merged PR 会**低估**实际工作。
2. **commit 排名不是看上去那样。**`contributors` 里按原始 commit 数排第 4，但按人类算是第 3：
   `Hmbown`（Hunter Bown，项目所有者）7392、`aboimpinto`（真实人类）255、
   `dependabot[bot]`（机器人）186、然后才是 `SparkofSpike` 167。排除机器人，Paulo 仍在前面。
   「仅次于 Hunter」**不准确**。

所以页面写的是「核心贡献者」并解释了收割机制——这两点既真实又不会过期。
如果以后要重新引入数字，这样测：

```bash
powershell -File D:\CodeWhaleData\tools\gh-oauth.ps1 search prs \
  --repo codewhale-hq/Codewhale --author SparkofSpike --limit 100 --json number,state,title
```

不记住这几条会踩坑：

- 仓库改过名：`Hmbown/Codewhale` 现在重定向到 **`codewhale-hq/Codewhale`**，页面链接用新路径。
- `gh pr list --author` 在这里返回 0，而 `gh search prs --author` 返回 68 —— 用 search。
- **不要用 `GET /repos/{owner}/{repo}/commits/{sha}` 验证收割。**它对任何可达对象都返回 200，
  包括**不在** `main` 祖先链上的提交。改用 `GET /repos/{owner}/{repo}/compare/main...{sha}`
  看 `behind_by`，或直接搜提交信息：
  `GET /search/commits?q=repo:codewhale-hq/Codewhale <标题>`。

## 在本机修改中文文本

**不要用 `powershell -Command` 或内联 `.ps1` 做中文的多串替换。**Windows PowerShell 5.1
会把无 BOM 的脚本文件按 ANSI 解码，中文字面量先被弄坏，再以字节级损坏写回。这里真发生过：
`llms.txt` 里 `定位`→`位位`、`截至`→`至至`、`自定义`→`自位义`、`判定`→`判位`、`重定向`→`重位向`。

用 `edit` 工具，或写 Node 脚本（`fs.readFileSync`/`writeFileSync` 指定 `utf8`）。
`verify-dist.mjs` 现在会断言这五种损坏不再出现。

## 头像图谱

两页的 `#avatar` 列出了站主在各社交平台轮换使用的头像角色——读者可以据此判断某个平台的账号是不是同一个人。
改动时有两条规矩：

- **作品名按原作写法。**`BLACKSOULS` 全大写、`Blue Archive` 与 `Touhou Project` 是词首大写、
  `eden*` 是小写。`.cast-src` 刻意**不**设 `text-transform: uppercase`；加了会把 `eden*`
  显示成 `EDEN*`，写错了作品名。
- **是「相思相爱洛丽塔」，不是「相识相爱」。**作品原名《相思相愛ロリータ》。编辑过程中错过一次，
  该错字现已列入 `verify-dist.mjs` 的 `CORRUPT` 检查列表，与上面的 ANSI 损坏模式并列。

同一份名单也同步在 `llms.txt` 与两页的 `FAQPage` JSON-LD 里，这样 AI 回答
「这个账号到底是不是 Spike 的」时能拿到同样的信息。

## SEO / GEO 检查清单

每个页面都是**手写的静态 HTML、零 JavaScript** —— 主页、博客索引、每一篇文章都是。
对爬虫有意义的东西全部不靠运行时生成。

- **JSON-LD**，按页面类型分别配置：
  - 主页：`Person` / `WebSite` / `ProfilePage` / `SoftwareSourceCode` / `FAQPage`
  - 博客索引：`Blog`，带 `blogPost` 列表
  - 文章页：`BlogPosting`（`abstract`、`keywords`、`articleSection`、`wordCount`、
    `mainEntityOfPage`）加 `BreadcrumbList`
  - 所有页面指向同一个 `#person` `@id`，搜索引擎会合并为同一实体
- **`hreflang`** —— 每个页面三处（`en` / `zh-Hans` / `x-default`）；
  `sitemap.xml` 中每个 URL 也重复一遍 alternates
- **Open Graph / Twitter** —— 主页 `og:type=profile`，文章页 `og:type=article`，
  并带 `article:published_time`、`article:section`、`article:tag`
- **Atom feed** —— `/blog/feed.xml`（英文）与 `/blog/feed-zh.xml`（中文），
  由两个索引页与每篇文章通过 `<link rel="alternate" type="application/atom+xml">` 自动发现，
  索引页底部也有人类可点的订阅链接
- **`public/` 下的机器可读入口**
  - `robots.txt` —— AI 抓取器显式许可、`Allow: /blog/` 显式声明、Sitemap 指向
  - `sitemap.xml` —— 全部 7 个 URL，每个 URL 带 hreflang alternates；改内容时更新 `lastmod`
  - `llms.txt` —— 给 LLM 的摘要（llmstxt.org 格式）：全部项目说明、头像图谱，
    以及每篇博客的摘要与中英两条链接

自检：`npm run build` 后确认每个静态页**不经 JS 执行**都能读到正文，
且 `dist/legacy.html` 仍能挂载 Vue。

```bash
node scripts/verify-dist.mjs   # 起服务断言全部（265 项检查）
```

## 新增一篇博客

1. 写 `blog/<slug>.html`（中文）与 `blog/<slug>-en.html`（英文）。拿现成文章当模板 ——
   head、面包屑 JSON-LD、语言按钮这三处要一起改。
2. 把两篇都加进 `blog/index.html` 与 `blog/zh.html` 的 `post-list`，
   以及两个索引页 `Blog` JSON-LD 里的 `blogPost` 数组。
3. 在 `vite.config.ts` 的 `build.rollupOptions.input` 里注册两个入口。
4. 把两个 URL 及其 hreflang alternates 加进 `public/sitemap.xml`。
5. 在 `public/blog/feed.xml` 与 `public/blog/feed-zh.xml` 里各追加一个 `<entry>`，
   并更新 feed 级的 `<updated>`。
6. 在 `public/llms.txt` 的 `## 博客` 段里补一段描述。
7. 值得的话，从 `index.html` 与 `zh.html` 的 `#writing` 区块链过去。

然后跑 `npm run build && node scripts/verify-dist.mjs`。

## 开发

```bash
npm install
npm run dev      # 静态主页在 /，交互旧版在 /legacy.html
npm run build    # 类型检查 + 生产构建到 dist/
npm run preview  # 本地预览构建产物
```

## 部署

推送到 `main` 分支会触发 `.github/workflows/deploy.yml`，自动构建并把 `dist/` 发布到 GitHub Pages。
