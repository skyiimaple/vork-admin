import { describe, expect, it } from 'vitest'
import {
  ALL_ICON_ENTRIES,
  MOTION_ICON_NAMES,
  STATIC_ICON_NAMES,
  filterIconCatalog,
} from './icon-catalog'

describe('icon-catalog utils', () => {
  it('exposes real static and motion SVG icon names from vork-ui', () => {
    expect(STATIC_ICON_NAMES).toEqual(
      expect.arrayContaining(['toolbox', 'sparkles', 'github', 'file-text', 'link-2']),
    )
    expect(MOTION_ICON_NAMES).toEqual(expect.arrayContaining(['brand-vork', 'brand-vork-space']))
    expect(ALL_ICON_ENTRIES.length).toBe(STATIC_ICON_NAMES.length + MOTION_ICON_NAMES.length)
  })

  it('filters icons by kind and keyword with no duplicate kind+name pairs', () => {
    const keys = ALL_ICON_ENTRIES.map((item) => `${item.kind}:${item.name}`)
    expect(new Set(keys).size).toBe(keys.length)

    const motionOnly = filterIconCatalog({ kind: 'motion', query: 'brand' })
    expect(motionOnly.length).toBeGreaterThanOrEqual(2)
    expect(motionOnly.every((item) => item.kind === 'motion')).toBe(true)

    const staticGithub = filterIconCatalog({ kind: 'icon', query: 'GITHUB' })
    expect(staticGithub).toEqual([{ name: 'github', kind: 'icon' }])

    expect(filterIconCatalog({ kind: 'all', query: 'not-exist-icon-xyz' })).toEqual([])
  })
})
