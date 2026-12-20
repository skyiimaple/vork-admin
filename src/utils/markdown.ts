import DOMPurify from 'dompurify'
import { Marked } from 'marked'

const markdown = new Marked()

export function renderMarkdown(body: string) {
  return DOMPurify.sanitize(markdown.parse(body, { async: false }) as string, {
    USE_PROFILES: { html: true },
  })
}

export type MarkdownSegment = { kind: 'html'; html: string } | { kind: 'svg'; code: string }

export interface MarkdownTocItem {
  level: 1 | 2 | 3
  text: string
  id: string
}

const SVG_DIRECTIVE_RE = /^\s*::motion-svg\[([a-z0-9][a-z0-9_-]{1,63})\]\s*$/
const FENCE_RE = /^\s*(```|~~~)/
const HEADING_RE = /^(#{1,3})\s+(.+?)\s*#*$/

export function parseMarkdownSegments(
  body: string,
  renderChunk: (md: string) => string = renderMarkdown,
): MarkdownSegment[] {
  const lines = body.split(/\r?\n/)
  const segments: MarkdownSegment[] = []
  let buffer: string[] = []
  let inFence = false

  function flushBuffer() {
    const chunk = buffer.join('\n').trim()
    buffer = []
    if (chunk) {
      segments.push({ kind: 'html', html: renderChunk(chunk) })
    }
  }

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence
      buffer.push(line)
      continue
    }
    if (!inFence) {
      const svgMatch = SVG_DIRECTIVE_RE.exec(line)
      if (svgMatch?.[1]) {
        flushBuffer()
        segments.push({ kind: 'svg', code: svgMatch[1] })
        continue
      }
    }
    buffer.push(line)
  }

  flushBuffer()
  return segments
}

export function extractMarkdownToc(body: string): MarkdownTocItem[] {
  const lines = body.split(/\r?\n/)
  const items: MarkdownTocItem[] = []
  let inFence = false

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const match = HEADING_RE.exec(line)
    if (!match) continue
    const hashes = match[1] ?? '#'
    const rawText = (match[2] ?? '').trim()
    if (!rawText) continue
    const level = Math.min(3, Math.max(1, hashes.length)) as 1 | 2 | 3
    const id = rawText
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-')
    items.push({ level, text: rawText, id: id || `section-${items.length + 1}` })
  }

  return items
}
