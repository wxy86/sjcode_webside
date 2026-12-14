/**
 * 将 pdfjs-dist 的 CMap 与标准字体资源复制到 public/pdfjs 下，
 * 供浏览器端解析中文等 CID 字体 PDF 时使用，避免依赖外网 CDN。
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const targets = ['cmaps', 'standard_fonts']

for (const name of targets) {
  const source = path.join(root, 'node_modules', 'pdfjs-dist', name)
  const dest = path.join(root, 'public', 'pdfjs', name)

  if (!fs.existsSync(source)) {
    console.warn(`[pdfjs-assets] 未找到 ${source}，跳过`)
    continue
  }

  fs.rmSync(dest, { recursive: true, force: true })
  fs.cpSync(source, dest, { recursive: true })
  console.log(`[pdfjs-assets] 已复制 ${name} -> public/pdfjs/${name}`)
}
