import { describe, expect, it } from 'vitest'
import { parseTags, suggestSlug } from './slug'

describe('suggestSlug', () => {
  it('keeps lowercase letters and digits', () => {
    expect(suggestSlug('Pi 1.0 vs Codex')).toBe('pi-1-0-vs-codex')
  })

  it('returns empty when the title has no ascii words', () => {
    expect(suggestSlug('上海时间')).toBe('')
  })
})

describe('parseTags', () => {
  it('splits commas and drops duplicates', () => {
    expect(parseTags('笔记, AI，笔记')).toEqual(['笔记', 'AI'])
  })
})
