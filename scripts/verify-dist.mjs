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
  if (p === '/') p = '/index.html'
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

// 贡献区：不列具体计数，改为定性表述 + 说明 harvest 机制
check('/ 无统计条（已去具体数字）', !home.body.includes('class="stats"'))
check('/ 无主题计数', !home.body.includes('class="topic-count"'))
check('/ 无 "N merged" 残留计数', !/\(\d+ merged\)/.test(home.body))
check('/ 定性表述：核心贡献者', /core contributor/i.test(home.body))
check('/ 说明 harvest 机制', /harvest/i.test(home.body))
check('/ 说明 closed 不等于被拒', /closed PR here does not mean rejected/i.test(home.body))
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
check(`/ FAQ 用 details 折叠（${homeDetails} 项）`, homeDetails === 9)
check('/ FAQ 默认全收起（无 open 属性）', !/<details class="faq-item"\s+open/.test(home.body))
check('/ FAQ 无旧 dl 结构残留', !home.body.includes('<dl class="faq">'))
check('/ FAQ 含 summary', (home.body.match(/<summary>/g) || []).length === 9)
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

// 中文页同样：无计数，定性表述 + harvest 说明
check('/zh.html 无统计条', !zh.body.includes('class="stats"'))
check('/zh.html 无主题计数', !zh.body.includes('class="topic-count"'))
check('/zh.html 无残留计数', !/（\d+ 个已合并）/.test(zh.body))
check('/zh.html 定性表述：核心贡献者', zh.body.includes('核心贡献者'))
check('/zh.html 说明 harvest 机制', zh.body.includes('收割'))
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
for (const ja of JA_NAMES) {
  check(`/zh.html 头像日文行含 ${ja}`, zh.body.includes(ja))
}
check('/zh.html 无错误写法 リエフ', !zh.body.includes('リエフ'))

const zhDetails = (zh.body.match(/<details class="faq-item">/g) || []).length
check(`/zh.html FAQ 用 details 折叠（${zhDetails} 项）`, zhDetails === 9)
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

const sitemap = await get('/sitemap.xml')
check('sitemap 含根路径', sitemap.body.includes('<loc>https://sparkofspike.github.io/</loc>'))
check('sitemap 含 zh.html', sitemap.body.includes('<loc>https://sparkofspike.github.io/zh.html</loc>'))
check('sitemap 含 hreflang 互链', (sitemap.body.match(/xhtml:link/g) || []).length >= 4)

const llms = await get('/llms.txt')
check('llms.txt 含 Brain4Agent', llms.body.includes('Brain4Agent'))
check('llms.txt 含 RuStory', llms.body.includes('RuStory'))
check('llms.txt 含中文主页地址', llms.body.includes('https://sparkofspike.github.io/zh.html'))
check('llms.txt 无旧仓库路径', !llms.body.includes('Hmbown/Codewhale'))
check('llms.txt 含 harvest 说明', llms.body.includes('harvest'))
check('llms.txt 无具体计数', !/（\d+ 个已合并）/.test(llms.body))
check('llms.txt 含头像图谱', llms.body.includes('头像图谱'))
check('llms.txt 含 相思相爱洛丽塔 与日文原名',
  llms.body.includes('相思相爱洛丽塔') && llms.body.includes('相思相愛ロリータ'))
check('llms.txt 无错字 相识相爱', !llms.body.includes('相识相爱'))

/* ================= 中文编码完整性 ================= */
// 防止 PowerShell ANSI 解码导致的字节级损坏（曾发生：定位→位位，截至→至至）
const CORRUPT = ['位位', '至至', '自位义', '判位', '重位向', '相识相爱', 'リエフ']
for (const [label, r] of [['/', home], ['/zh.html', zh], ['/llms.txt', llms]]) {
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
