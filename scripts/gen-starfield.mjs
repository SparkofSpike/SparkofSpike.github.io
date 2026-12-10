// 生成内联星空 SVG data URI，注入 index.html 的星空块。
// 确定性伪随机（固定种子），重复运行结果一致。
//
// 关键约束（已由对照实验验证）：
//   1. fill / opacity / stroke / stroke-width / stroke-linecap 是可继承的 presentation attribute
//   2. r 是几何属性，在 <g> 上不继承 —— 写在 group 上会让 circle 半径变成 0，整层不可见
//   3. 零长度 subpath（M x y）不渲染，必须配极短线段（h.01）才会画出 round cap 圆点
//
// 因此用 stroke-linecap: round + 极短线段画点：每个点只需 'M123 456h.01'，比 <circle r=...> 省一半。
import fs from 'node:fs'

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PALETTE = ['#fff', '#e8e6f0', '#c9a84c', '#00bcd4', '#b9a6d8']
const OPACITY = [0.35, 0.55, 0.8, 1]

function buildTile({ size, count, seed, widths }) {
  const rnd = mulberry32(seed)
  // 按 (stroke, stroke-width, opacity) 分组——这三者都可继承
  const groups = new Map()

  for (let i = 0; i < count; i++) {
    const x = Math.floor(rnd() * size)
    const y = Math.floor(rnd() * size)
    const w = widths[Math.floor(rnd() * widths.length)]
    const stroke = PALETTE[Math.floor(rnd() * PALETTE.length)]
    const op = OPACITY[Math.floor(rnd() * OPACITY.length)]
    const key = `${stroke}|${w}|${op}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(`M${x} ${y}h.01`)
  }

  const body = [...groups.entries()]
    .map(([key, segs]) => {
      const [stroke, w, op] = key.split('|')
      return (
        `<g stroke='${stroke}' stroke-width='${w}' stroke-linecap='round' opacity='${op}'>` +
        `<path d='${segs.join('')}'/></g>`
      )
    })
    .join('')

  return `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'>${body}</svg>`
}

// 只编码必须编码的字符，保留单引号、斜杠、逗号、点等
const encode = (s) =>
  s.replace(/[^A-Za-z0-9\-_.!~*'()/:,=]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())

// 三层景深：远星密而暗、中星适中、近星疏而亮
const far = encode(buildTile({ size: 640, count: 110, seed: 20261210, widths: [1.8, 2.2] }))
const mid = encode(buildTile({ size: 900, count: 44, seed: 77712, widths: [2.6, 3.2] }))
const near = encode(buildTile({ size: 1400, count: 15, seed: 31415, widths: [4, 5] }))

const css = `background-image:
          url("data:image/svg+xml,${near}"),
          url("data:image/svg+xml,${mid}"),
          url("data:image/svg+xml,${far}");
        background-size: 1400px 1400px, 900px 900px, 640px 640px;
        background-repeat: repeat;`

// 目标文件固定为共享样式表（index.html 与 zh.html 共用）
const file = 'public/site.css'
let html = fs.readFileSync(file, 'utf8')

const PLACEHOLDER = '/*__STARFIELD__*/'
let mode
if (html.includes(PLACEHOLDER)) {
  html = html.replace(PLACEHOLDER, css)
  mode = 'placeholder'
} else {
  const re = /background-image:\s*\n\s*url\("data:image\/svg\+xml,[\s\S]*?background-repeat: repeat;/
  if (!re.test(html)) {
    console.error('既没有占位符，也没有可识别的星空块，未做修改')
    process.exit(1)
  }
  html = html.replace(re, css)
  mode = 'existing-block'
}

fs.writeFileSync(file, html, 'utf8')

const total = far.length + mid.length + near.length
console.log(`星空注入完成（${file}，模式：${mode}）：3 层 / 169 点，data URI 合计 ${(total / 1024).toFixed(1)} KB`)
console.log(`  far  (110 点) ${far.length} B`)
console.log(`  mid  ( 44 点) ${mid.length} B`)
console.log(`  near ( 15 点) ${near.length} B`)

// 自检：确认点用的是 h.01（可渲染），不是零长度
const check = fs.readFileSync(file, 'utf8')
const segs = (check.match(/h\.01/g) || []).length
console.log(`自检 h.01 段数: ${segs}（应为 169）`)
console.log(`自检二次编码 %2523: ${check.includes('%2523') ? '存在（异常）' : '无'}`)
console.log(`${file} 总大小: ${(check.length / 1024).toFixed(1)} KB`)
