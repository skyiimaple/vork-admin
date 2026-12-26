import { api } from './client'

export type MiniappSkinId = 'default' | 'winter-snow' | 'new-year'
export type MiniappPetKind = 'zodiac' | 'snowman' | 'lantern'

export type MiniappSkinSchedule =
  { mode: 'annual'; start: string; end: string } | { mode: 'range'; start: string; end: string }

export interface MiniappEasterEggConfig {
  id: string
  unlockCard: string
  triggerTaps: number
  windowMs: number
  hintText: string
  tapText: string
  unlockText: string
  unlockedTapText: string
}

export interface MiniappSkinConfig {
  id: MiniappSkinId
  schedule: MiniappSkinSchedule | null
  pet: MiniappPetKind
  petYearOverride: number | null
  cards: string[]
  easterEgg: MiniappEasterEggConfig | null
}

export interface MiniappHomeConfig {
  defaultSkin: MiniappSkinId
  forceSkin: MiniappSkinId | null
  skins: MiniappSkinConfig[]
}

export interface MiniappCatalogOption {
  id: string
  label: string
  description: string
  kind?: 'regular' | 'seasonal' | 'egg'
  lockedPet?: MiniappPetKind | null
}

export interface MiniappCatalog {
  skins: MiniappCatalogOption[]
  pets: MiniappCatalogOption[]
  cards: MiniappCatalogOption[]
}

export interface MiniappAdminSummary {
  appKey: string
  name: string
  description: string | null
  defaultSkin: MiniappSkinId
  forceSkin: MiniappSkinId | null
  activeSkinToday: MiniappSkinId
  skinCount: number
  updatedAt: string | null
}

export interface MiniappAdminDetail {
  appKey: string
  name: string
  description: string | null
  config: MiniappHomeConfig
  defaultConfig: MiniappHomeConfig
  catalog: MiniappCatalog
  activeSkinToday: MiniappSkinId
  updatedAt: string | null
}

export function listMiniapps() {
  return api<MiniappAdminSummary[]>('/api/v1/admin/miniapp')
}

export function getMiniappConfig(appKey: string) {
  return api<MiniappAdminDetail>(`/api/v1/admin/miniapp/${encodeURIComponent(appKey)}/config`)
}

export function updateMiniappConfig(appKey: string, payload: MiniappHomeConfig) {
  return api<MiniappAdminDetail>(`/api/v1/admin/miniapp/${encodeURIComponent(appKey)}/config`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function resetMiniappConfig(appKey: string) {
  return api<MiniappAdminDetail>(
    `/api/v1/admin/miniapp/${encodeURIComponent(appKey)}/config/reset`,
    { method: 'POST' },
  )
}
