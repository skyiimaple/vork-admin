import { MOTION_ICONS, STATIC_ICONS } from 'vork-ui'

export type IconKind = 'icon' | 'motion'

export interface IconCatalogEntry {
  name: string
  kind: IconKind
}

export const MOTION_ICON_NAMES: readonly string[] = Object.keys(MOTION_ICONS).sort()
export const STATIC_ICON_NAMES: readonly string[] = Object.keys(STATIC_ICONS).sort()

export const ALL_ICON_ENTRIES: readonly IconCatalogEntry[] = [
  ...MOTION_ICON_NAMES.map((name) => ({ name, kind: 'motion' as const })),
  ...STATIC_ICON_NAMES.map((name) => ({ name, kind: 'icon' as const })),
]

export function filterIconCatalog(options: {
  kind: 'all' | IconKind
  query: string
}): IconCatalogEntry[] {
  const needle = options.query.trim().toLowerCase()
  return ALL_ICON_ENTRIES.filter((entry) => {
    if (options.kind !== 'all' && entry.kind !== options.kind) return false
    if (!needle) return true
    return entry.name.toLowerCase().includes(needle)
  })
}
