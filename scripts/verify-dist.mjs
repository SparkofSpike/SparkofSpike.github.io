import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve('dist')
const PORT = 4188

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  // 目录请求（/ 与 /blog/）回落到 index.html，与 GitHub Pages 行为一致
  if (p.endsWith('/')) p += 'index.html'
  const file = path.join(ROOT, p)
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' })
    return res.end('404')
  }
  const ext = path.extname(file)
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
  res.end(fs.readFileSync(file))
})

await new Promise((r) => server.listen(PORT, r))

const base = `http://127.0.0.1:${PORT}`
const get = async (u) => {
  const r = await fetch(base + u)
  return { status: r.status, ct: r.headers.get('content-type') || '', body: await r.text() }
}

const checks = []
const check = (label, cond) => checks.push([label, !!cond])

const PROJECTS = ['Brain4Agent', 'RuStory', 'Sh1Zuku_Translate', 'CSExtensions']

/* ================= 英文页 / ================= */
const home = await get('/')
console.log(`[/] ${home.status} ${home.ct} ${home.body.length} bytes`)
check('/ 返回 200', home.status === 200)
check('/ 不含 id="app" 挂载点', !home.body.includes('id="app"'))
check('/ 不含 module script', !/<script[^>]*type="module"/.test(home.body))
check('/ 不含内联 <style>（样式已抽到 site.css）', !/<style>/.test(home.body))
check('/ 引用 /site.css', home.body.includes('href="/site.css"'))
check('/ lang="en"', home.body.includes('<html lang="en">'))
check('/ 含英文正文 self-described', home.body.includes('self-described'))
check('/ 不含中文正文（已移出到 zh.html）', !home.body.includes('野班子程序员') && !home.body.includes('Spike 是谁'))
check('/ 语言按钮指向 /zh.html', /class="lang"[^>]*href="\/zh\.html"/.test(home.body))
check('/ 含 hreflang zh-Hans', home.body.includes('hreflang="zh-Hans"'))
check('/ 含 hreflang x-default', home.body.includes('hreflang="x-default"'))
check('/ canonical 指向自身', home.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/"'))
check('/ 含旧版链接 /legacy.html', home.body.includes('href="/legacy.html"'))
check('/ 含 JSON-LD Person', home.body.includes('"@type": "Person"'))
check('/ 含 JSON-LD SoftwareSourceCode', home.body.includes('"@type": "SoftwareSourceCode"'))
check('/ 含 StatCounter', home.body.includes('sc_project'))

// 贡献区：不列具体计数，只作定性陈述
check('/ 无统计条（已去具体数字）', !home.body.includes('class="stats"'))
check('/ 无主题计数', !home.body.includes('class="topic-count"'))
check('/ 无 "N merged" 残留计数', !/\(\d+ merged\)/.test(home.body))
check('/ 定性表述：核心贡献者', /core contributor/i.test(home.body))
check('/ 不解释 harvest（避免为 closed PR 预设辩护）', !/harvest/i.test(home.body))
check('/ 不解释 closed PR（避免自我辩护）', !/closed PR here does not mean rejected/i.test(home.body))
for (const n of ['5482', '5507', '5613', '5793', '6662', '6663', '4981', '6830', '7217', '6929']) {
  const inPull = home.body.includes(`/Codewhale/pull/${n}`)
  const inIssue = home.body.includes(`/Codewhale/issues/${n}`)
  check(`/ 贡献区块含 CodeWhale #${n}`, inPull || inIssue)
}
// Index-Translate：不再声明数量，但 PR 号仍应覆盖
const itSet = new Set((home.body.match(/bilibili\/Index-Translate\/pull\/(\d+)/g) || [])
  .map((s) => s.match(/(\d+)$/)[1]))
check(`/ Index-Translate 覆盖 ${itSet.size} 个不同 PR`, itSet.size >= 11)
// awesome 列表收录
check('/ 含 awesome-agent-cortex', home.body.includes('awesome-agent-cortex'))
check('/ 含 awesome-agent-memory', home.body.includes('awesome-agent-memory'))
check('/ 含 awesome-harness-engineering', home.body.includes('awesome-harness-engineering'))

// FAQ 必须默认折叠：用 details，且无 open 属性
const homeDetails = (home.body.match(/<details class="faq-item">/g) || []).length
check(`/ FAQ 用 details 折叠（${homeDetails} 项）`, homeDetails === 10)
check('/ FAQ 默认全收起（无 open 属性）', !/<details class="faq-item"\s+open/.test(home.body))
check('/ FAQ 无旧 dl 结构残留', !home.body.includes('<dl class="faq">'))
check('/ FAQ 含 summary（10 条问答 + 2 个爱好折叠区）', (home.body.match(/<summary>/g) || []).length === 12)
check('/ 含 FAQPage 结构化数据', home.body.includes('"@type": "FAQPage"'))
check('/ 无旧仓库路径 Hmbown', !home.body.includes('Hmbown/Codewhale'))
check('/ 使用新仓库路径 codewhale-hq', home.body.includes('codewhale-hq/Codewhale'))
for (const p of PROJECTS) {
  check(`/ 含项目 ${p}`, home.body.includes(p) && home.body.includes(`github.com/SparkofSpike/${p}`))
}
check('/ 含 B4A 简称', home.body.includes('B4A'))
check('/ 含 B4A 关键技术点（BM25 / SQLite / corpus_missing）',
  home.body.includes('BM25') && home.body.includes('SQLite') && home.body.includes('corpus_missing'))

// 头像图谱：8 个角色 / 5 个作品
const AVATARS = ['Leaf', 'Little Sister Alice', 'Tachibana Nozomi', 'Flandre Scarlet', 'Cirno', 'Rumia', 'Chishima Mako', 'Sion']
const castCards = (home.body.match(/class="cast">/g) || []).length
check(`/ 头像区块含 8 个角色（实得 ${castCards}）`, castCards === 8)
for (const a of AVATARS) {
  check(`/ 头像区块含角色 ${a}`, home.body.includes(a))
}
for (const t of ['BLACKSOULS', 'Blue Archive', 'Touhou Project', 'eden*']) {
  check(`/ 头像区块含作品 ${t}`, home.body.includes(t))
}
check('/ 头像区块含 相思相爱洛丽塔', home.body.includes('相思相爱洛丽塔'))
check('/ 无错字 相识相爱', !home.body.includes('相识相爱'))
check('/ 含 avatar 锚点', home.body.includes('id="avatar"'))
check('/ #avatar 已改为折叠区（details）', /<details class="hobby" id="avatar">/.test(home.body))
check('/ #interests 已改为折叠区（details）', /<details class="hobby" id="interests">/.test(home.body))

// 第二行必须是日文原名（不是中文/罗马字）
const JA_NAMES = ['リィフ', '妹アリス', '橘ノゾミ', 'フランドール・スカーレット', 'チルノ', 'ルーミア', '千島まこ', 'シオン']
for (const ja of JA_NAMES) {
  check(`/ 头像日文行含 ${ja}`, home.body.includes(ja))
}
check('/ 无错误写法 リエフ', !home.body.includes('リエフ'))
check('/ 含作品拉丁名 Soushisouai Lolita', home.body.includes('Soushisouai Lolita'))

/* ================= 中文页 /zh.html ================= */
const zh = await get('/zh.html')
console.log(`[/zh.html] ${zh.status} ${zh.ct} ${zh.body.length} bytes`)
check('/zh.html 返回 200', zh.status === 200)
check('/zh.html lang="zh-Hans"', zh.body.includes('<html lang="zh-Hans">'))
check('/zh.html 不含 id="app" 挂载点', !zh.body.includes('id="app"'))
check('/zh.html 不含 module script', !/<script[^>]*type="module"/.test(zh.body))
check('/zh.html 不含内联 <style>', !/<style>/.test(zh.body))
check('/zh.html 引用 /site.css', zh.body.includes('href="/site.css"'))
check('/zh.html 含中文正文（野班子程序员）', zh.body.includes('野班子程序员'))
check('/zh.html 含中文 FAQ', zh.body.includes('Spike 是谁'))
check('/zh.html 不含英文正文 self-described', !zh.body.includes('self-described'))
// 标语是英文原文，不翻译（带 lang="en" 标注）
check('/zh.html 标语保留英文原文', zh.body.includes('A truly unruly freewheeling creature.'))
check('/zh.html 标语未被译成中文', !zh.body.includes('真正不守规矩'))
check('/zh.html 标语带 lang="en" 标注',
  /<p class="lead" lang="en">A truly unruly freewheeling creature\.<\/p>/.test(zh.body))
check('/ 标语同样是英文原文', home.body.includes('A truly unruly freewheeling creature.'))
check('/zh.html 语言按钮指向 /', /class="lang"[^>]*href="\/"/.test(zh.body))
check('/zh.html canonical 指向自身',
  zh.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/zh.html"'))
check('/zh.html 含 hreflang en 指向 /',
  /hreflang="en" href="https:\/\/sparkofspike\.github\.io\/"/.test(zh.body))
check('/zh.html 含 hreflang x-default', zh.body.includes('hreflang="x-default"'))
check('/zh.html 含旧版链接 /legacy.html', zh.body.includes('href="/legacy.html"'))
check('/zh.html 含 JSON-LD Person', zh.body.includes('"@type": "Person"'))
check('/zh.html 含 StatCounter', zh.body.includes('sc_project'))

// 中文页同样：无计数，只作定性陈述
check('/zh.html 无统计条', !zh.body.includes('class="stats"'))
check('/zh.html 无主题计数', !zh.body.includes('class="topic-count"'))
check('/zh.html 无残留计数', !/（\d+ 个已合并）/.test(zh.body))
check('/zh.html 定性表述：核心贡献者', zh.body.includes('核心贡献者'))
check('/zh.html 不解释 harvest', !zh.body.includes('收割'))
const zhItSet = new Set((zh.body.match(/bilibili\/Index-Translate\/pull\/(\d+)/g) || [])
  .map((s) => s.match(/(\d+)$/)[1]))
check(`/zh.html Index-Translate 覆盖 ${zhItSet.size} 个不同 PR`, zhItSet.size >= 11)
check('/zh.html 含 awesome 列表收录', zh.body.includes('awesome-agent-cortex'))

// 中文页头像图谱
const zhCast = (zh.body.match(/class="cast">/g) || []).length
check(`/zh.html 头像区块含 8 个角色（实得 ${zhCast}）`, zhCast === 8)
for (const a of ['莉耶芙', '妹妹爱丽丝', '橘望', '芙兰朵露·斯卡雷特', '琪露诺', '露米娅', '千岛茉子', '诗音']) {
  check(`/zh.html 头像区块含角色 ${a}`, zh.body.includes(a))
}
for (const t of ['BLACKSOULS', '碧蓝档案', '东方Project', 'eden*']) {
  check(`/zh.html 头像区块含作品 ${t}`, zh.body.includes(t))
}
check('/zh.html 含 相思相爱洛丽塔', zh.body.includes('相思相爱洛丽塔'))
check('/zh.html 无错字 相识相爱', !zh.body.includes('相识相爱'))
check('/zh.html 含 avatar 锚点', zh.body.includes('id="avatar"'))
check('/zh.html #avatar 已改为折叠区', /<details class="hobby" id="avatar">/.test(zh.body))
check('/zh.html #interests 已改为折叠区', /<details class="hobby" id="interests">/.test(zh.body))
for (const ja of JA_NAMES) {
  check(`/zh.html 头像日文行含 ${ja}`, zh.body.includes(ja))
}
check('/zh.html 无错误写法 リエフ', !zh.body.includes('リエフ'))

const zhDetails = (zh.body.match(/<details class="faq-item">/g) || []).length
check(`/zh.html FAQ 用 details 折叠（${zhDetails} 项）`, zhDetails === 10)
check('/zh.html FAQ 默认全收起', !/<details class="faq-item"\s+open/.test(zh.body))
check('/zh.html FAQ 无旧 dl 结构残留', !zh.body.includes('<dl class="faq">'))
check('/zh.html 含 FAQPage 结构化数据', zh.body.includes('"@type": "FAQPage"'))
check('/zh.html 无旧仓库路径 Hmbown', !zh.body.includes('Hmbown/Codewhale'))
for (const p of PROJECTS) {
  check(`/zh.html 含项目 ${p}`, zh.body.includes(p) && zh.body.includes(`github.com/SparkofSpike/${p}`))
}
check('/zh.html 含 B4A 关键技术点', zh.body.includes('BM25') && zh.body.includes('corpus_missing'))

/* ================= 旧版 /legacy.html ================= */
const legacy = await get('/legacy.html')
console.log(`[/legacy.html] ${legacy.status} ${legacy.ct} ${legacy.body.length} bytes`)
check('/legacy.html 返回 200', legacy.status === 200)
check('/legacy.html 含 id="app"', legacy.body.includes('id="app"'))
check('/legacy.html 引用 hashed JS', /assets\/legacy-[^"]+\.js/.test(legacy.body))
check('/legacy.html 含 noindex', legacy.body.includes('noindex, follow'))
check('/legacy.html 无静态正文', !legacy.body.includes('self-described'))

const jsPath = legacy.body.match(/src="(\/assets\/legacy-[^"]+\.js)"/)[1]
const js = await get(jsPath)
console.log(`[${jsPath}] ${js.status} ${js.ct} ${js.body.length} bytes`)
check(`${jsPath} 可加载`, js.status === 200 && js.body.length > 100000)

/* ================= 共用样式 ================= */
const css = await get('/site.css')
console.log(`[/site.css] ${css.status} ${css.ct} ${css.body.length} bytes`)
check('/site.css 可访问', css.status === 200)
check('/site.css 含三层星空 data URI', (css.body.match(/data:image\/svg\+xml/g) || []).length === 3)
check('/site.css 星空点数正确（169 个 h.01）', (css.body.match(/h\.01/g) || []).length === 169)
check('/site.css 无二次编码 %2523', !css.body.includes('%2523'))
check('/site.css 含玻璃卡片样式', css.body.includes('.card'))
check('/site.css 含项目卡片样式', css.body.includes('.proj'))
check('/site.css 含语言按钮样式', css.body.includes('.lang'))

/* ================= 机器可读入口 ================= */
for (const [label, p] of [
  ['robots.txt', '/robots.txt'],
  ['sitemap.xml', '/sitemap.xml'],
  ['llms.txt', '/llms.txt'],
  ['avata.png', '/avata.png'],
  ['favicon.svg', '/favicon.svg'],
]) {
  const r = await get(p)
  console.log(`[${p}] ${r.status} ${r.ct} ${r.body.length} bytes`)
  check(`${p} 可访问`, r.status === 200)
}

const robots = await get('/robots.txt')
check('robots.txt 允许 GPTBot', robots.body.includes('User-agent: GPTBot'))
check('robots.txt 未屏蔽 legacy', !/Disallow:\s*\/legacy/.test(robots.body))
check('robots.txt 未屏蔽 zh.html', !/Disallow:\s*\/zh\.html/.test(robots.body))
check('robots.txt 显式允许 /blog/', robots.body.includes('Allow: /blog/'))
check('robots.txt 未屏蔽 blog feed', !/Disallow:\s*\/blog\/feed/.test(robots.body))

const sitemap = await get('/sitemap.xml')
check('sitemap 含根路径', sitemap.body.includes('<loc>https://sparkofspike.github.io/</loc>'))
check('sitemap 含 zh.html', sitemap.body.includes('<loc>https://sparkofspike.github.io/zh.html</loc>'))
check('sitemap 含 hreflang 互链', (sitemap.body.match(/xhtml:link/g) || []).length >= 4)
check('sitemap 含博客索引', sitemap.body.includes('https://sparkofspike.github.io/blog/'))
check('sitemap 含中文博客索引', sitemap.body.includes('https://sparkofspike.github.io/blog/zh.html'))
check('sitemap 含文章（中英）', sitemap.body.includes('localization-and-codewhale-en.html') && sitemap.body.includes('localization-and-codewhale.html'))

const llms = await get('/llms.txt')
check('llms.txt 含 Brain4Agent', llms.body.includes('Brain4Agent'))
check('llms.txt 含 RuStory', llms.body.includes('RuStory'))
check('llms.txt 含中文主页地址', llms.body.includes('https://sparkofspike.github.io/zh.html'))
check('llms.txt 无旧仓库路径', !llms.body.includes('Hmbown/Codewhale'))
check('llms.txt 不解释 harvest', !llms.body.includes('harvest'))
check('llms.txt 无具体计数', !/（\d+ 个已合并）/.test(llms.body))
check('llms.txt 含头像图谱', llms.body.includes('头像图谱'))
check('llms.txt 含 相思相爱洛丽塔 与日文原名',
  llms.body.includes('相思相爱洛丽塔') && llms.body.includes('相思相愛ロリータ'))
check('llms.txt 无错字 相识相爱', !llms.body.includes('相识相爱'))
check('llms.txt 含博客段', llms.body.includes('## 博客'))
check('llms.txt 含文章标题', llms.body.includes('我，汉化与 CodeWhale'))
check('llms.txt 含两语言文章链接',
  llms.body.includes('localization-and-codewhale.html') && llms.body.includes('localization-and-codewhale-en.html'))

/* ================= 博客：索引页 ================= */
const blogEn = await get('/blog/')
console.log(`[/blog/] ${blogEn.status} ${blogEn.ct} ${blogEn.body.length} bytes`)
check('/blog/ 返回 200', blogEn.status === 200)
check('/blog/ lang="en"', blogEn.body.includes('<html lang="en">'))
check('/blog/ 无 module script', !/<script[^>]*type="module"/.test(blogEn.body))
check('/blog/ 无内联 <style>', !/<style>/.test(blogEn.body))
check('/blog/ 单一 h1', (blogEn.body.match(/<h1[ >]/g) || []).length === 1)
check('/blog/ canonical 自指',
  blogEn.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/blog/"'))
check('/blog/ 含 hreflang zh-Hans', blogEn.body.includes('hreflang="zh-Hans"'))
check('/blog/ 含 hreflang x-default', blogEn.body.includes('hreflang="x-default"'))
check('/blog/ 含 meta robots', blogEn.body.includes('name="robots"'))
check('/blog/ 含 og:type website', blogEn.body.includes('property="og:type" content="website"'))
check('/blog/ 含 twitter:card', blogEn.body.includes('name="twitter:card"'))
check('/blog/ 含 rel=me', blogEn.body.includes('rel="me"'))
check('/blog/ 含 Blog JSON-LD', blogEn.body.includes('"@type": "Blog"'))
check('/blog/ 含 BlogPosting JSON-LD', blogEn.body.includes('"@type": "BlogPosting"'))
check('/blog/ 含 Atom 自动发现',
  /rel="alternate" type="application\/atom\+xml"[^>]*href="\/blog\/feed\.xml"/.test(blogEn.body))
check('/blog/ 列出文章', blogEn.body.includes('localization-and-codewhale-en.html'))

const blogZh = await get('/blog/zh.html')
console.log(`[/blog/zh.html] ${blogZh.status} ${blogZh.ct} ${blogZh.body.length} bytes`)
check('/blog/zh.html 返回 200', blogZh.status === 200)
check('/blog/zh.html lang="zh-Hans"', blogZh.body.includes('<html lang="zh-Hans">'))
check('/blog/zh.html 无 module script', !/<script[^>]*type="module"/.test(blogZh.body))
check('/blog/zh.html 单一 h1', (blogZh.body.match(/<h1[ >]/g) || []).length === 1)
check('/blog/zh.html canonical 自指',
  blogZh.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/blog/zh.html"'))
check('/blog/zh.html 含 Blog JSON-LD', blogZh.body.includes('"@type": "Blog"'))
check('/blog/zh.html 含 Atom 自动发现',
  /rel="alternate" type="application\/atom\+xml"[^>]*href="\/blog\/feed-zh\.xml"/.test(blogZh.body))
check('/blog/zh.html 列出文章', blogZh.body.includes('localization-and-codewhale.html'))

/* ================= 博客：文章页 ================= */
const postZh = await get('/blog/localization-and-codewhale.html')
console.log(`[/blog/localization-and-codewhale.html] ${postZh.status} ${postZh.ct} ${postZh.body.length} bytes`)
check('中文文章 返回 200', postZh.status === 200)
check('中文文章 lang="zh-Hans"', postZh.body.includes('<html lang="zh-Hans">'))
check('中文文章 无 module script', !/<script[^>]*type="module"/.test(postZh.body))
check('中文文章 单一 h1', (postZh.body.match(/<h1[ >]/g) || []).length === 1)
check('中文文章 canonical 自指',
  postZh.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/blog/localization-and-codewhale.html"'))
check('中文文章 含 og:type article',
  postZh.body.includes('property="og:type" content="article"'))
check('中文文章 含 article:published_time',
  postZh.body.includes('property="article:published_time" content="2026-12-10"'))
check('中文文章 含 article:section', postZh.body.includes('property="article:section"'))
check('中文文章 含 article:tag', postZh.body.includes('property="article:tag"'))
check('中文文章 含 BlogPosting', postZh.body.includes('"@type": "BlogPosting"'))
check('中文文章 含 BreadcrumbList', postZh.body.includes('"@type": "BreadcrumbList"'))
check('中文文章 含 mainEntityOfPage', postZh.body.includes('"mainEntityOfPage"'))
check('中文文章 含 keywords', postZh.body.includes('"keywords"'))
check('中文文章 含 abstract', postZh.body.includes('"abstract"'))
check('中文文章 含 Atom 自动发现', postZh.body.includes('application/atom+xml'))
// 正文实际存在（不是占位符或空壳）
check('中文文章 正文含开头', postZh.body.includes('熟悉我的人应该都知道'))
check('中文文章 正文含结尾', postZh.body.includes('我要全部重新握在手里'))
check('中文文章 无占位符残留', !postZh.body.includes('__POST_BODY__'))
check('中文文章 正文段落 >= 11', (postZh.body.match(/<p[ >]/g) || []).length >= 11)

const postEn = await get('/blog/localization-and-codewhale-en.html')
console.log(`[/blog/localization-and-codewhale-en.html] ${postEn.status} ${postEn.ct} ${postEn.body.length} bytes`)
check('英文文章 返回 200', postEn.status === 200)
check('英文文章 lang="en"', postEn.body.includes('<html lang="en">'))
check('英文文章 无 module script', !/<script[^>]*type="module"/.test(postEn.body))
check('英文文章 单一 h1', (postEn.body.match(/<h1[ >]/g) || []).length === 1)
check('英文文章 canonical 自指',
  postEn.body.includes('<link rel="canonical" href="https://sparkofspike.github.io/blog/localization-and-codewhale-en.html"'))
check('英文文章 含 og:type article',
  postEn.body.includes('property="og:type" content="article"'))
check('英文文章 含 BlogPosting', postEn.body.includes('"@type": "BlogPosting"'))
check('英文文章 含 BreadcrumbList', postEn.body.includes('"@type": "BreadcrumbList"'))
check('英文文章 含 mainEntityOfPage', postEn.body.includes('"mainEntityOfPage"'))
check('英文文章 正文含开头', postEn.body.includes('Anyone who knows me probably knows'))
check('英文文章 正文含结尾', postEn.body.includes('I will take all back into my hands'))
check('英文文章 无占位符残留', !postEn.body.includes('__POST_BODY__'))

// 两语言文章互链
check('中文文章 链到英文版', postZh.body.includes('localization-and-codewhale-en.html'))
check('英文文章 链到中文版', postEn.body.includes('localization-and-codewhale.html'))
check('中文文章 hreflang 指向英文版',
  /hreflang="en" href="https:\/\/sparkofspike\.github\.io\/blog\/localization-and-codewhale-en\.html"/.test(postZh.body))
check('英文文章 hreflang 指向中文版',
  /hreflang="zh-Hans" href="https:\/\/sparkofspike\.github\.io\/blog\/localization-and-codewhale\.html"/.test(postEn.body))

/* ================= 博客：Atom feed ================= */
const feedEn = await get('/blog/feed.xml')
console.log(`[/blog/feed.xml] ${feedEn.status} ${feedEn.ct} ${feedEn.body.length} bytes`)
check('英文 feed 返回 200', feedEn.status === 200)
check('英文 feed 是 XML', /xml/.test(feedEn.ct))
check('英文 feed 含 Atom 命名空间', feedEn.body.includes('http://www.w3.org/2005/Atom'))
check('英文 feed 含文章标题', feedEn.body.includes('Me, Localization, and CodeWhale'))
check('英文 feed 含文章链接',
  feedEn.body.includes('localization-and-codewhale-en.html'))
check('英文 feed 有 updated', feedEn.body.includes('<updated>'))

const feedZh = await get('/blog/feed-zh.xml')
console.log(`[/blog/feed-zh.xml] ${feedZh.status} ${feedZh.ct} ${feedZh.body.length} bytes`)
check('中文 feed 返回 200', feedZh.status === 200)
check('中文 feed 含 Atom 命名空间', feedZh.body.includes('http://www.w3.org/2005/Atom'))
check('中文 feed 含文章标题', feedZh.body.includes('我，汉化与 CodeWhale'))
check('中文 feed 含文章链接', feedZh.body.includes('localization-and-codewhale.html'))

/* ================= 首页与博客互链 ================= */
check('/ 含写作区块入口', home.body.includes('id="writing"'))
check('/ 链到英文博客', home.body.includes('/blog/localization-and-codewhale-en.html'))
check('/zh.html 含写作区块入口', zh.body.includes('id="writing"'))
check('/zh.html 链到中文博客', zh.body.includes('/blog/localization-and-codewhale.html'))

/* ================= 博客：身份标记（隐形标签） ================= */
// 每个博客页必须自带完整 Person 实体，而不是只靠 @id 引用，
// 否则抓取器只看单页时不知道 #person 是谁。
const BLOG_PAGES = [
  ['/blog/', blogEn],
  ['/blog/zh.html', blogZh],
  ['/blog/localization-and-codewhale.html', postZh],
  ['/blog/localization-and-codewhale-en.html', postEn],
]
for (const [label, r] of BLOG_PAGES) {
  check(`${label} JSON-LD 含 Person 实体`, r.body.includes('"@type": "Person"'))
  check(`${label} Person 带完整别名列表`,
    r.body.includes('"alternateName": ["Sp1ke", "SparkofSpike", "Sh1Zuku", "Tentak0", "ZAKOTAKO", "EVILEVILNEKO"]'))
  check(`${label} Person 带 sameAs GitHub`, r.body.includes('https://github.com/SparkofSpike'))
  check(`${label} Person 带 sameAs Bilibili`, r.body.includes('https://space.bilibili.com/442717506'))
  check(`${label} 含 meta keywords`, r.body.includes('name="keywords"'))
  check(`${label} keywords 含 SparkofSpike`, /name="keywords" content="[^"]*SparkofSpike/.test(r.body))
  check(`${label} keywords 含 Sh1Zuku`, /name="keywords" content="[^"]*Sh1Zuku/.test(r.body))
  check(`${label} 含 meta author`, r.body.includes('name="author" content="Spike (SparkofSpike)"'))
  check(`${label} 含 rel=author`, r.body.includes('rel="author"'))
  check(`${label} 含 rel=me`, r.body.includes('rel="me"'))
  check(`${label} 含 application-name`, r.body.includes('name="application-name"'))
  // 隐形标签不得反而变成可见的垃圾文字
  check(`${label} 无隐藏文字注入（无 .sr-only 堆砌）`,
    !/SparkofSpike[\s,、]*SparkofSpike[\s,、]*SparkofSpike/.test(r.body))
}

/* ================= 内容权重：以开源贡献为主体 ================= */
// 目标：AI/搜索引擎读到的实体与问答以贡献为主，个人爱好降级到折叠区。
// 这些断言防止爱好词重新泄漏回 Person.knowsAbout 或 FAQ 主体。
const HOBBY_WORDS = ['Galgame', 'Lovecraftian', 'Occultism', 'Theology', 'Religious Studies',
  'BLACKSOULS', 'Blue Archive', 'Touhou Project', 'VALORANT', 'Grandmaster', 'Worldbuilding',
  'GalGame', '洛氏恐怖', '克苏鲁', '神秘学', '神学', '宗教学', '碧蓝档案', '东方Project', '无畏契约', '守望先锋', '世界观构筑']

for (const [label, r, kws] of [['/', home, HOBBY_WORDS], ['/zh.html', zh, ['洛氏恐怖', '克苏鲁', '神秘学', '神学', '宗教学', '碧蓝档案', '东方Project', '无畏契约', '守望先锋', '世界观构筑']]]) {
  const ld = JSON.parse(r.body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])
  const per = ld['@graph'].find((x) => x['@type'] === 'Person')
  const ka = per.knowsAbout || []
  const leaked = ka.filter((k) => kws.some((w) => k.toLowerCase().includes(w.toLowerCase())))
  check(`${label} Person.knowsAbout 不含爱好词（实得 ${leaked.join('/') || '无'}）`, leaked.length === 0)
  check(`${label} Person.description 不含段位`, !/Immortal|Grandmaster|神话段位|单排宗师|CS S\+/.test(per.description))

  // FAQPage 主体必须是贡献相关问答
  const faq = ld['@graph'].find((x) => x['@type'] === 'FAQPage')
  const qs = faq.mainEntity.map((q) => q.name)
  check(`${label} FAQPage 有 ${qs.length} 条问答`, qs.length === 10)
  const contribQs = qs.filter((q) => /contribut|maintain|open-source|贡献|维护者/.test(q))
  check(`${label} FAQPage 含 >=2 条贡献主线问答（实得 ${contribQs.length}）`, contribQs.length >= 2)
  const hobbyQs = qs.filter((q) => /avatar|account|头像|账号/.test(q))
  check(`${label} FAQPage 不再含头像辨识问答`, hobbyQs.length === 0)

  // 贡献实体必须存在且指向真实仓库
  const types = ld['@graph'].map((x) => x['@type'])
  check(`${label} 含 SoftwareSourceCode 实体`, types.includes('SoftwareSourceCode'))
  check(`${label} 含 CollectionPage 贡献集合`, types.includes('CollectionPage'))
  check(`${label} 含 CodeWhale 实体`, r.body.includes('"@id": "https://sparkofspike.github.io/#codewhale"'))
  check(`${label} 含 Index-Translate 实体`, r.body.includes('"@id": "https://sparkofspike.github.io/#index-translate"'))
}

// 贡献定位：陈述身份，不写会过期的计数
// 曾踩过的坑：在 FAQ 里写死「243 commits / 第二大贡献者 / 11 项修复」，
// 这些数字每次提交都会变。README 早已规定「不写计数」，此处一并守住。
for (const [label, r] of [['/', home], ['/zh.html', zh]]) {
  // 不得自我降格式免责声明
  check(`${label} 无「无 push/无合并权」式声明`,
    !/no push and no merge rights|没有 push、没有合并权/.test(r.body))
  check(`${label} 无「贡献者而非维护者」式自我降格`,
    !/contributor, not a maintainer|贡献者而非维护者/.test(r.body))
  check(`${label} 不误称仓库归 Hunter Bown 所有`,
    !/repository is owned by Hunter Bown|仓库归 Hunter Bown 所有/.test(r.body))
  // 必须正面陈述协作者身份
  check(`${label} 写明 direct collaborator / 直接协作者`,
    /direct collaborator|直接协作者/.test(r.body))

  // 不写会过期的 commit 计数
  const body = r.body.replace(/<script[\s\S]*?<\/script>/g, '')
  check(`${label} 正文不出现 commit 计数`,
    !/\b\d+\s*(commits?|次 Commit|commits counted)\b|commit 数计|by commit count|\d+\s*次提交/i.test(body))
  check(`${label} 正文不出现第 N 名排位`,
    !/second-largest contributor|第二大贡献者|全站第\s*\d/.test(body))
  check(`${label} 正文不出现「N 项修复已合并」式计数`,
    !/(eleven|\d+)\s+merged fixes|\d+\s*项修复已全部合并|提交的\s*\d+\s*项修复/.test(body))
}

// 中文文档负责人：这是可核查的具体事实，必须写在主页上
// 依据（2026-12-30 核实）：docs/zh_hans 下 72 个文档；
// .github/workflows/zh-hans-review-signal.yml 中 review.user.login == 'SparkofSpike'；
// 该 workflow 对应的 zh-hans-review 是 protect-main ruleset 的 required status check。
for (const [label, r, kws] of [
  ['/', home, [/single-handedly localized every zh-Hans doc/i, /docs\/zh_hans/, /zh-hans-review/i]],
  ['/zh.html', zh, [/独立负责全部中文文档/, /docs\/zh_hans/, /zh-hans-review|必需状态检查/]],
]) {
  for (const re of kws) {
    check(`${label} 陈述中文文档负责人（${re.source.slice(0, 24)}…）`, re.test(r.body))
  }
  check(`${label} 说明中文改动必经其 review`,
    /must pass his review|必须经他 review|必经其 review|必须通过的那道 review/.test(r.body))
}

// 重构类贡献必须出现在贡献区（不只是 refactor 前缀的 3 个）
for (const [label, r, kws] of [
  ['/', home, ['codewhale-tui-persistence','codewhale-tui-clipboard','codewhale-tui-support']],
  ['/zh.html', zh, ['codewhale-tui-persistence','codewhale-tui-clipboard','codewhale-tui-support']],
]) {
  for (const k of kws) check(`${label} 贡献区列出拆分出的 crate ${k}`, r.body.includes(k))
  for (const n of ['7871','7869','7866','7876','7877','7878','6661','7814']) {
    check(`${label} 重构类 PR #${n}`, r.body.includes(`/Codewhale/pull/${n}`))
  }
}

// 贡献区必须排在项目区之前（页面上先讲对外的开源工作）
for (const [label, r] of [['/', home], ['/zh.html', zh]]) {
  const c = r.body.indexOf('id="contributions"')
  const p = r.body.indexOf('id="projects"')
  check(`${label} contributions 排在 projects 之前`, c > 0 && p > 0 && c < p)
}

// llms.txt 同样以贡献为主体
const llmsGuide = await get('/llms.txt')
check('llms.txt 无段位残留', !/无畏契约神话|守望先锋单排|CS S\+/.test(llmsGuide.body))
check('llms.txt 含维护者/贡献者区分', llmsGuide.body.includes('维护者'))
check('llms.txt 贡献章节在自有项目之前',
  llmsGuide.body.indexOf('## 开源贡献') > 0 &&
  llmsGuide.body.indexOf('## 开源贡献') < llmsGuide.body.indexOf('## 自有项目'))

/* ================= 中文编码完整性 ================= */
// 防止 PowerShell ANSI 解码导致的字节级损坏（曾发生：定位→位位，截至→至至）
const CORRUPT = ['位位', '至至', '自位义', '判位', '重位向', '相识相爱', 'リエフ']
for (const [label, r] of [['/', home], ['/zh.html', zh], ['/llms.txt', llms],
  ['/blog/', blogEn], ['/blog/zh.html', blogZh],
  ['/blog/localization-and-codewhale.html', postZh],
  ['/blog/localization-and-codewhale-en.html', postEn]]) {
  check(`${label} 无 U+FFFD 替换字符`, !/\uFFFD/.test(r.body))
  check(`${label} 无已知字符损坏`, !CORRUPT.some((b) => r.body.includes(b)))
}

/* ================= 结果 ================= */
console.log('\n--- 断言 ---')
let fail = 0
for (const [label, ok] of checks) {
  if (!ok) fail++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`)
}
console.log(`\n${checks.length - fail}/${checks.length} 通过`)

server.closeAllConnections?.()
await new Promise((r) => server.close(r))
process.exitCode = fail === 0 ? 0 : 1
