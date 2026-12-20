import { Marked } from 'marked'
import { describe, expect, it } from 'vitest'
import { extractMarkdownToc, parseMarkdownSegments } from './markdown'

const testMarked = new Marked()

describe('markdown helpers', () => {
  it('splits ::motion-svg[code] directives while ignoring directives inside fenced code blocks', () => {
    const input = [
      '# 架构总览',
      '',
      '正文说明。',
      '',
      '::motion-svg[arch-flow]',
      '',
      '```md',
      '::motion-svg[literal-example]',
      '```',
      '',
      '结语。',
    ].join('\n')

    const segments = parseMarkdownSegments(
      input,
      (chunk) => testMarked.parse(chunk, { async: false }) as string,
    )
    expect(segments.map((s) => s.kind)).toEqual(['html', 'svg', 'html'])
    expect(segments[1]).toEqual({ kind: 'svg', code: 'arch-flow' })
    expect(segments[2]).toMatchObject({ kind: 'html' })
    if (segments[2]?.kind === 'html') {
      expect(segments[2].html).toContain('literal-example')
    }
  })

  it('extracts h1-h3 headings for TOC and skips headings inside code fences', () => {
    const input = ['# 主标题', '## 小节 A', '```bash', '# shell comment', '```', '### 子项 B'].join(
      '\n',
    )

    expect(extractMarkdownToc(input)).toEqual([
      { level: 1, text: '主标题', id: '主标题' },
      { level: 2, text: '小节 A', id: '小节-a' },
      { level: 3, text: '子项 B', id: '子项-b' },
    ])
  })
})
