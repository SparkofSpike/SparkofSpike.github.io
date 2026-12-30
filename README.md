# Spike's Personal Site

**[sparkofspike.github.io](https://sparkofspike.github.io/)** · English · [简体中文](./README.zh-CN.md)

Personal homepage of **Spike** (a.k.a. Sp1ke / SparkofSpike / Sh1Zuku / Tentak0 / ZAKOTAKO / EVILEVILNEKO) —
a self-taught developer, AIGC practitioner, FPS player, hardcore Galgame player, Lovecraftian horror
devotee, and reader of occultism, theology and religious studies.

## Tech Stack

- **Vue 3** + **TypeScript**
- **Element Plus**
- **Vite**

## Page Structure — read before editing content

The site has **three pages**. Two are meant to be crawled; the third is optional.

1. **`index.html` — English canonical page (static, no JavaScript).**
   - Hand-written HTML. All copy in English only.
   - Reached at `/`. Language button links to `/zh.html`.
2. **`zh.html` — Chinese canonical page (static, no JavaScript).**
   - Hand-written HTML. All copy in Chinese only.
   - Reached at `/zh.html`. Language button links back to `/`.
   - The two pages cross-link with `hreflang` (`en`, `zh-Hans`, `x-default`) and each declares
     its own `canonical`, so neither is a duplicate of the other.
3. **`legacy.html` — the animated SPA (Vue).**
   - The original full experience: starfield, tag cloud, in-page language toggle.
   - Marked `noindex, follow` and `canonical` → `/`, so it never competes with the static
     pages for rankings. Reached via the link at the bottom of either homepage.
   - Its copy lives in `src/i18n/index.ts`. **Not required to match the static pages** —
     because it is not indexed, drift there costs nothing in SEO terms.

**Editing copy means editing the matching static HTML file.** English changes go in
`index.html`, Chinese changes go in `zh.html`. They are intentionally independent: the
Chinese page is written natively, not translated sentence-by-sentence.

All three entries are declared in `vite.config.ts` under `build.rollupOptions.input`.

## Shared styling

Both static pages share `public/site.css`, so decoration is authored once. Decoration is
**pure CSS with zero JavaScript**: nebula glows and a three-layer starfield are drawn with
`body::before` / `body::after` pseudo-elements, adding no DOM nodes and no text a crawler
would need to skip.

The starfield is an inline SVG data URI (169 dots across 3 depth layers) injected into
`public/site.css` by `scripts/gen-starfield.mjs`. Regenerate it with:

```bash
npm run starfield
```

Two SVG facts that script depends on, both verified experimentally — change these and the field
silently disappears:

- `r` is a **geometry** attribute and is **not inherited**. Setting it on `<g>` collapses every
  `circle` to radius 0. Use `stroke-width` instead, which *is* inherited.
- A zero-length subpath (`M x y`) does **not** render. It needs a hairline segment (`h.01`) before
  `stroke-linecap: round` paints a dot.

Text visibility never depends on CSS: the entrance animation only animates `transform`, never
`opacity`, so content stays readable even if the animation never runs.

## FAQ accordion

The FAQ is collapsed by default using native `<details>` / `<summary>` — **no JavaScript**. The
open/closed chevron is a CSS `::before` that rotates 45°, and the browser's default marker is
hidden. Two consequences worth knowing before changing it:

- **Answers stay in the HTML when collapsed.** Collapsed `<details>` content is still in the DOM,
  so crawlers and LLMs read it. The alternative — hiding answers with CSS and toggling a class —
  would have removed them from the accessible text.
- **The FAQ also ships as `FAQPage` JSON-LD** on both pages, because `<details>` drops the
  `<dl>/<dt>/<dd>` semantics that previously implied question/answer structure. If you edit an
  answer, edit the matching `acceptedAnswer` text too.

## Why the contributions section has no numbers

The Contributions section deliberately states **no counts**. Two measurements on 2026-12-10 made
the numbers unreliable in a way that hurt more than helped:

1. **Closed PRs in CodeWhale are routinely harvested, not rejected.** Upstream re-lands a closed
   PR's commits on `main` under a separate branch — there is literally a branch named
   `codex/v097-harvest-pr5318`, and `#5086`, `#7134`, `#7219`, `#7323`, `#7689`, `#7691` all have
   their content in `main` without ever being merged through the PR. Counting only merged PRs
   therefore *undercounts* the real work.
2. **Commit rank is not what it looks like.** `contributors` puts SparkofSpike 4th by raw commit
   count, but 3rd among humans: `Hmbown` (Hunter Bown, the project's founder) 7392, `aboimpinto` (a real
   person) 255, `dependabot[bot]` 186 (a bot), then `SparkofSpike` 167. Excluding the bot still
   leaves Paulo ahead. "Second only to Hunter" is **not** accurate.

So the page says *core contributor* and explains the harvesting, which is both true and durable.
If you ever reintroduce numbers, measure them like this:

```bash
powershell -File D:\CodeWhaleData\tools\gh-oauth.ps1 search prs \
  --repo codewhale-hq/Codewhale --author SparkofSpike --limit 100 --json number,state,title
```

Notes that will bite otherwise:

- The repo moved: `Hmbown/Codewhale` now redirects to **`codewhale-hq/Codewhale`**. Links use the
  new path.
- `gh pr list --author` returned 0 here while `gh search prs --author` returned 68 — use search.
- **Do not verify harvesting with `GET /repos/{owner}/{repo}/commits/{sha}`.** It returns 200 for
  any reachable object, including commits that are *not* ancestors of `main`. Use
  `GET /repos/{owner}/{repo}/compare/main...{sha}` and check `behind_by`, or search commit
  messages: `GET /search/commits?q=repo:codewhale-hq/Codewhale <subject>`.

## Editing Chinese text on this machine

**Do not do multi-string replacement of Chinese text through `powershell -Command` or an inline
`.ps1`.** Windows PowerShell 5.1 decodes a script file without a BOM as ANSI, so Chinese literals
get mangled and then written back as byte-level corruption. This actually happened here:
`定位`→`位位`, `截至`→`至至`, `自定义`→`自位义`, `判定`→`判位`, `重定向`→`重位向` in `llms.txt`.

Use the `edit` tool, or a Node script (`fs.readFileSync`/`writeFileSync` with `utf8`).
`verify-dist.mjs` now asserts that none of those five corruptions come back.

## The avatar rosette

`#avatar` on both pages lists the characters whose art gets used as the site owner's avatar across
social platforms — a reader can use it to judge whether an account elsewhere really is the same
person. Two rules when editing it:

- **Titles are written as the work writes them.** `BLACKSOULS` is upper-case, `Blue Archive` and
  `Touhou Project` are title-case, `eden*` is lower-case. `.cast-src` deliberately does **not** set
  `text-transform: uppercase`; doing so turned `eden*` into `EDEN*` and misrepresented the title.
- **`相思相爱洛丽塔`, not `相识相爱`.** The work is *相思相愛ロリータ*. The wrong characters were used
  once during editing, so the misspelling is now in the `CORRUPT` list that `verify-dist.mjs`
  checks, alongside the ANSI-mangling patterns above.

The same list is mirrored in `llms.txt` and in the `FAQPage` JSON-LD on both pages, so an assistant
answering "is this account really Spike's?" has the same information.

## SEO / GEO Checklist

Every page is a **hand-written static HTML file with zero JavaScript** — home, blog index, and each
post. Nothing that matters to a crawler is produced at runtime.

- **JSON-LD**, tailored per page type:
  - home: `Person` / `WebSite` / `ProfilePage` / `SoftwareSourceCode` / `FAQPage`
  - blog index: `Blog` with its `blogPost` list
  - blog post: `BlogPosting` (`abstract`, `keywords`, `articleSection`, `wordCount`,
    `mainEntityOfPage`) plus `BreadcrumbList`
  - every page points at the same `#person` `@id`, so engines merge them into one entity
- **`hreflang`** — three links on every page (`en`, `zh-Hans`, `x-default`); the same alternates
  repeat per URL in `sitemap.xml`
- **Open Graph / Twitter** — `og:type` is `profile` on the homepages and `article` on posts, with
  `article:published_time`, `article:section` and `article:tag`
- **Atom feeds** — `/blog/feed.xml` (English) and `/blog/feed-zh.xml` (Chinese), auto-discovered
  from both blog indexes and every post via `<link rel="alternate" type="application/atom+xml">`,
  and also linked visibly for humans
- **Machine-readable entries under `public/`**
  - `robots.txt` — explicit allow for AI crawlers, explicit `Allow: /blog/`, Sitemap pointer
  - `sitemap.xml` — all 7 URLs with per-URL hreflang alternates; bump `lastmod` on change
  - `llms.txt` — LLM-facing summary (llmstxt.org format): every project described, the avatar
    roster, and every blog post summarised with both language URLs

Self-check: after `npm run build`, confirm every static page contains its copy **without**
executing JavaScript, and that `dist/legacy.html` still mounts Vue.

```bash
node scripts/verify-dist.mjs   # serves dist/ and asserts everything (340 checks)
```

## Content weighting — contributions first, hobbies folded

The site is deliberately weighted toward open-source and engineering work, because that is what
AI engines and search engines should say about the site's owner. Personal hobbies and subculture
material is **kept but demoted**, not deleted:

- **Not in the machine-readable core.** `Person.knowsAbout` on both homepages lists only
  engineering topics. `Person.description`, `og:description` and `twitter:description` carry no
  competitive rank (VALORANT Immortal / CS S+ / Overwatch Grandmaster) and no subculture preferences.
- **Not in the FAQ body.** The FAQ no longer has an avatar-identification question; that content
  lives in the folded `#avatar` block instead. Two contribution questions were added in its place:
  "What are Spike's main open-source contributions?" and "Is Spike a maintainer or just a
  contributor?"
- **Folded, not hidden.** `#interests` and `#avatar` are native `<details>` blocks
  (`details.hobby`). Collapsed `<details>` content stays in the DOM, so crawlers and LLMs still
  read it — it simply stops being the page's main subject.
- **Contributions come first.** In `<main>` the order is about → contributions → projects →
  writing → faq → interests → avatar → find-me. Contributions deliberately precedes your own
  projects: the point is to lead with work on other people's projects.
- **Contribution entities exist.** `SoftwareSourceCode` nodes for `#codewhale` and
  `#index-translate` sit alongside the four own-project nodes, plus a `CollectionPage`
  `#contributions` that ties them together.

`verify-dist.mjs` enforces this with the "内容权重" assertions: hobby words reappearing in
`knowsAbout`, a rank reappearing in `Person.description`, the FAQ losing its contribution
questions, or `contributions` drifting after `projects` will all fail the build check.

If you ever add a real hobby section (a proper page rather than a folded block), move it to its own
URL and keep `llms.txt` and `Person.knowsAbout` clean.

## Adding a post

1. Write `blog/<slug>.html` (Chinese) and `blog/<slug>-en.html` (English). Copy an existing post as
   the template — the head, breadcrumb JSON-LD and language button all need to be edited together.
2. Add both to `blog/index.html` and `blog/zh.html` (the `post-list`), and to the `blogPost` array
   in each index's `Blog` JSON-LD.
3. Register both entries in `vite.config.ts` under `build.rollupOptions.input`.
4. Add both URLs to `public/sitemap.xml` with their hreflang alternates.
5. Append an `<entry>` to `public/blog/feed.xml` and `public/blog/feed-zh.xml`, and update the
   feed-level `<updated>`.
6. Describe it in `public/llms.txt` under `## 博客`.
7. Link it from the `#writing` section of `index.html` and `zh.html` if it is worth surfacing.

Then `npm run build && node scripts/verify-dist.mjs`.

## Development

```bash
npm install
npm run dev      # static homepage at /, legacy SPA at /legacy.html
npm run build    # type-check + production build into dist/
npm run preview  # serve the built site locally
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the site and publishes
`dist/` to GitHub Pages.
