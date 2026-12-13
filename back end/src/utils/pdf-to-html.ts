/**
 * PDF → HTML 解析工具
 *
 * 使用 pdfjs-dist 在浏览器端提取 PDF 文本，并按字号、行间距还原为
 * 标题 / 段落 / 列表等语义化 HTML，供后台保存到 help_documents.content_html，
 * 前台帮助中心直接渲染。
 *
 * @module utils/pdf-to-html
 */
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

/**
 * 按需加载 pdfjs-dist（约 4MB），避免帮助管理页首屏加载解析器。
 * 只有真正上传 PDF 时才会下载解析库。
 */
type PdfjsModule = typeof import('pdfjs-dist')
let pdfjsPromise: Promise<PdfjsModule> | null = null

function loadPdfjs(): Promise<PdfjsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = workerUrl
      return mod
    })
  }
  return pdfjsPromise
}

export interface PdfParseResult {
  /** 解析后的 HTML 正文 */
  html: string
  /** PDF 页数 */
  pageCount: number
  /** PDF 元数据中的标题（可能为空） */
  title: string
  /** 提取到的文本总长度 */
  textLength: number
}

interface RawLine {
  page: number
  y: number
  text: string
  height: number
}

type Block =
  | { type: 'h1' | 'h2' | 'h3' | 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }

const CJK_RE = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]/
const PAGE_NUMBER_RE = /^(第\s*\d+\s*页(\s*共\s*\d+\s*页)?|\d+\s*\/\s*\d+|\d{1,4})$/i
const LIST_BULLET_RE = /^([•·▪◦●○■□◆◇\-–—*])\s+(.*)$/
const LIST_NUMBER_RE = /^(\d{1,3})[.)、]\s*(.*)$/
const HEADING_NUMBER_RE = /^(第[一二三四五六七八九十百]+[章节部分篇]|[一二三四五六七八九十]+、|\d+(\.\d+)*[.、]?\s)/

/** HTML 转义 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** 拼接两段文本：中文直接相连，英文/数字之间补空格 */
function joinText(prev: string, next: string): string {
  if (!prev) return next
  if (!next) return prev
  const last = prev.slice(-1)
  const first = next.slice(0, 1)
  if (prev.endsWith('-')) {
    return prev.slice(0, -1) + next
  }
  if (CJK_RE.test(last) || CJK_RE.test(first)) {
    return prev + next
  }
  return `${prev} ${next}`
}

/** 合并行内文本片段 */
function joinLineItems(parts: Array<{ text: string; x: number; width: number; height: number }>): string {
  let text = ''
  let endX = -Infinity
  let lastHeight = 0
  for (const part of parts) {
    if (!text) {
      text = part.text
    } else {
      const gap = part.x - endX
      const needSpace =
        gap > Math.max(1.2, Math.min(part.height, lastHeight) * 0.24) &&
        !/\s$/.test(text) &&
        !/^\s/.test(part.text)
      text += (needSpace ? ' ' : '') + part.text
    }
    endX = part.x + part.width
    lastHeight = part.height
  }
  return text.replace(/\s+/g, ' ').trim()
}

/** 取文本长度加权的字号众数，作为正文字号 */
function detectBodySize(lines: RawLine[]): number {
  const histogram = new Map<number, number>()
  for (const line of lines) {
    const size = Math.round(line.height * 2) / 2
    if (size <= 0) continue
    histogram.set(size, (histogram.get(size) || 0) + line.text.length)
  }
  let best = 0
  let bestWeight = -1
  for (const [size, weight] of histogram) {
    if (weight > bestWeight) {
      best = size
      bestWeight = weight
    }
  }
  return best || 12
}

/** 过滤页眉、页脚与页码 */
function removeRepeatedLines(pages: RawLine[][]): RawLine[][] {
  if (pages.length >= 3) {
    const counter = new Map<string, number>()
    for (const lines of pages) {
      if (!lines.length) continue
      const candidates = [lines[0].text, lines[lines.length - 1].text]
      for (const text of candidates) {
        const key = text.trim()
        if (!key || key.length > 60) continue
        counter.set(key, (counter.get(key) || 0) + 1)
      }
    }
    const repeated = new Set<string>()
    for (const [text, count] of counter) {
      if (count >= Math.ceil(pages.length * 0.6)) repeated.add(text)
    }
    return pages.map((lines) =>
      lines.filter((line, index) => {
        const isEdge = index === 0 || index === lines.length - 1
        if (isEdge && repeated.has(line.text)) return false
        return true
      })
    )
  }
  return pages
}

/** 将解析出的行转换为语义化 HTML */
function buildHtml(lines: RawLine[]): string {
  if (!lines.length) return ''

  const bodySize = detectBodySize(lines)
  const blocks: Block[] = []
  let paragraph = ''
  let paragraphHeight = 0
  let paragraphY = 0
  let paragraphPage = -1
  let list: { type: 'ul' | 'ol'; items: string[] } | null = null

  const flushParagraph = () => {
    const text = paragraph.trim()
    if (text) blocks.push({ type: 'p', text })
    paragraph = ''
  }
  const flushList = () => {
    if (list && list.items.length) blocks.push(list)
    list = null
  }

  for (const line of lines) {
    const text = line.text.trim()
    if (!text) continue

    // 页码 / 纯数字行直接跳过
    if (PAGE_NUMBER_RE.test(text)) continue

    const ratio = line.height / bodySize
    let heading: 'h1' | 'h2' | 'h3' | null = null
    if (ratio >= 1.6) heading = 'h1'
    else if (ratio >= 1.32) heading = 'h2'
    else if (ratio >= 1.14 && text.length <= 60 && !/[。！？；]$/.test(text)) heading = 'h3'

    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({ type: heading, text })
      continue
    }

    const bullet = text.match(LIST_BULLET_RE)
    const numbered = text.match(LIST_NUMBER_RE)
    if (bullet || numbered) {
      flushParagraph()
      const type: 'ul' | 'ol' = bullet ? 'ul' : 'ol'
      const item = (bullet ? bullet[2] : numbered ? numbered[2] : text).trim()
      if (!list || list.type !== type) {
        flushList()
        list = { type, items: [] }
      }
      if (item) list.items.push(item)
      continue
    }

    if (HEADING_NUMBER_RE.test(text) && text.length <= 50 && line.height >= bodySize * 1.08) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'h3', text })
      continue
    }

    flushList()

    const gap = line.y - paragraphY
    const sameParagraph =
      paragraph.length > 0 &&
      paragraphPage === line.page &&
      gap > 0 &&
      gap <= Math.max(paragraphHeight, line.height) * 1.6

    if (sameParagraph) {
      paragraph = joinText(paragraph, text)
      paragraphHeight = line.height
      paragraphY = line.y
    } else {
      flushParagraph()
      paragraph = text
      paragraphHeight = line.height
      paragraphY = line.y
      paragraphPage = line.page
    }
  }

  flushParagraph()
  flushList()

  return blocks
    .map((block) => {
      if ('items' in block) {
        const tag = block.type as 'ul' | 'ol'
        return `<${tag}>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>`
      }
      const tag = block.type
      return `<${tag}>${escapeHtml(block.text)}</${tag}>`
    })
    .join('\n')
}

/**
 * 解析 PDF 文件为 HTML
 * @param file PDF 文件
 * @param onProgress 解析进度回调（0-100）
 */
export async function parsePdfToHtml(
  file: File,
  onProgress?: (percent: number, stage: string) => void
): Promise<PdfParseResult> {
  onProgress?.(5, '正在读取 PDF 文件...')
  const buffer = await file.arrayBuffer()

  onProgress?.(12, '正在加载 PDF 解析器...')
  const { getDocument, Util } = await loadPdfjs()
  const loadingTask = getDocument({ data: new Uint8Array(buffer), isEvalSupported: false })
  const pdf = await loadingTask.promise

  try {
    const pageCount = pdf.numPages
    const pageLines: RawLine[][] = []
    let metaTitle = ''

    try {
      const metadata = await pdf.getMetadata()
      const info = metadata?.info as { Title?: string } | undefined
      metaTitle = (info?.Title || '').trim()
    } catch {
      // 元数据读取失败不影响正文解析
    }

    for (let pageNo = 1; pageNo <= pageCount; pageNo++) {
      const page = await pdf.getPage(pageNo)
      const viewport = page.getViewport({ scale: 1 })
      const content = await page.getTextContent()
      const items = (content.items as unknown[])
        .map((item) => item as Record<string, unknown>)
        .filter((item) => typeof item.str === 'string' && String(item.str).trim() !== '')

      const layout = items.map((item) => {
        const transformed = Util.transform(
          viewport.transform,
          item.transform as number[]
        )
        return {
          text: String(item.str),
          x: transformed[4],
          y: transformed[5],
          width: Number(item.width) || 0,
          height: Number(item.height) || 10
        }
      })

      layout.sort((a, b) => (a.y === b.y ? a.x - b.x : a.y - b.y))

      const lines: RawLine[] = []
      let current: typeof layout = []
      let currentY = 0
      let currentHeight = 0

      const flush = () => {
        if (!current.length) return
        const text = joinLineItems(current)
        if (text) {
          lines.push({ page: pageNo, y: currentY, text, height: currentHeight })
        }
        current = []
      }

      for (const item of layout) {
        if (!current.length) {
          current = [item]
          currentY = item.y
          currentHeight = item.height
          continue
        }
        const tolerance = Math.max(2, Math.min(item.height, currentHeight) * 0.55)
        if (Math.abs(item.y - currentY) <= tolerance) {
          current.push(item)
          currentHeight = Math.max(currentHeight, item.height)
        } else {
          flush()
          current = [item]
          currentY = item.y
          currentHeight = item.height
        }
      }
      flush()

      pageLines.push(lines)
      page.cleanup()
      onProgress?.(
        Math.round(12 + ((pageNo / pageCount) * 78)),
        `正在解析第 ${pageNo}/${pageCount} 页...`
      )
    }

    const cleaned = removeRepeatedLines(pageLines)
    const allLines = cleaned.flat()
    const textLength = allLines.reduce((sum, line) => sum + line.text.length, 0)
    if (textLength < 10) {
      throw new Error('未从 PDF 中提取到文本，可能是扫描版 PDF。请上传可复制文字的 PDF，或先进行 OCR 处理。')
    }

    onProgress?.(94, '正在生成 HTML 结构...')
    const html = buildHtml(allLines)
    onProgress?.(100, '解析完成')
    return { html, pageCount, title: metaTitle, textLength }
  } finally {
    await pdf.destroy()
  }
}
