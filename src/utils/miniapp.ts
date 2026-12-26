import type {
  MiniappCatalog,
  MiniappHomeConfig,
  MiniappPetKind,
  MiniappSkinConfig,
  MiniappSkinId,
  MiniappSkinSchedule,
} from '@/api/miniapp'

export type MiniappBadgeVariant = 'success' | 'info' | 'warning'

export interface MiniappSkinMeta {
  label: string
  icon: string
  badgeVariant: MiniappBadgeVariant
  lockedPet: MiniappPetKind | null
  defaultSchedule: { start: string; end: string }
}

export interface MiniappPetMeta {
  label: string
  previewLabel: string
}

export const SKIN_META: Readonly<Record<MiniappSkinId, MiniappSkinMeta>> = {
  default: {
    label: '默认皮肤',
    icon: 'sun',
    badgeVariant: 'success',
    lockedPet: null,
    defaultSchedule: { start: '01-01', end: '12-31' },
  },
  'winter-snow': {
    label: '限时冰雪皮肤',
    icon: 'snowflake',
    badgeVariant: 'info',
    lockedPet: 'snowman',
    defaultSchedule: { start: '12-12', end: '12-27' },
  },
  'new-year': {
    label: '元旦跨年皮肤',
    icon: 'sparkles',
    badgeVariant: 'warning',
    lockedPet: 'lantern',
    defaultSchedule: { start: '12-28', end: '01-05' },
  },
}

export const PET_META: Readonly<Record<MiniappPetKind, MiniappPetMeta>> = {
  zodiac: {
    label: '当年生肖（按公历）',
    previewLabel: '当年生肖（按公历）',
  },
  snowman: {
    label: '圣诞雪人',
    previewLabel: '圣诞帽小雪人',
  },
  lantern: {
    label: '元旦小灯笼',
    previewLabel: '元旦小灯笼',
  },
}

export const LOCKED_SKIN_PETS: Partial<Record<MiniappSkinId, MiniappPetKind>> = Object.fromEntries(
  (Object.entries(SKIN_META) as [MiniappSkinId, MiniappSkinMeta][])
    .filter(([, meta]) => meta.lockedPet !== null)
    .map(([id, meta]) => [id, meta.lockedPet as MiniappPetKind]),
)

export function getSkinMeta(skinId: MiniappSkinId): MiniappSkinMeta {
  return SKIN_META[skinId] ?? SKIN_META.default
}

export function getSkinLabel(skinId: MiniappSkinId, catalog?: MiniappCatalog): string {
  const fromCatalog = catalog?.skins.find((s) => s.id === skinId)?.label
  return fromCatalog ?? SKIN_META[skinId]?.label ?? skinId
}

export function getPetLabel(petKind: MiniappPetKind, catalog?: MiniappCatalog): string {
  const fromCatalog = catalog?.pets.find((p) => p.id === petKind)?.label
  return fromCatalog ?? PET_META[petKind]?.label ?? petKind
}

export function getPetPreviewLabel(petKind: MiniappPetKind, catalog?: MiniappCatalog): string {
  return PET_META[petKind]?.previewLabel ?? getPetLabel(petKind, catalog)
}

export function getLockedPetForSkin(
  skinId: MiniappSkinId,
  catalog?: MiniappCatalog,
): MiniappPetKind | null {
  const fromCatalog = catalog?.skins.find((s) => s.id === skinId)
  if (fromCatalog && fromCatalog.lockedPet !== undefined) {
    return fromCatalog.lockedPet
  }
  return SKIN_META[skinId]?.lockedPet ?? null
}

export function enforceLockedSkinPets(
  config: MiniappHomeConfig,
  catalog?: MiniappCatalog,
): MiniappHomeConfig {
  return {
    ...config,
    skins: config.skins.map((skin) => {
      const locked = getLockedPetForSkin(skin.id, catalog)
      const pet: MiniappPetKind = locked ?? skin.pet
      return {
        ...skin,
        pet,
        petYearOverride: pet === 'zodiac' ? skin.petYearOverride : null,
      }
    }),
  }
}

export interface ZodiacOption {
  id: string
  label: string
  sampleYear: number
}

export const ZODIAC_OPTIONS: ZodiacOption[] = [
  { id: 'rat', label: '鼠', sampleYear: 2020 },
  { id: 'ox', label: '牛', sampleYear: 2021 },
  { id: 'tiger', label: '虎', sampleYear: 2022 },
  { id: 'rabbit', label: '兔', sampleYear: 2023 },
  { id: 'dragon', label: '龙', sampleYear: 2024 },
  { id: 'snake', label: '蛇', sampleYear: 2025 },
  { id: 'horse', label: '马', sampleYear: 2026 },
  { id: 'goat', label: '羊', sampleYear: 2027 },
  { id: 'monkey', label: '猴', sampleYear: 2028 },
  { id: 'rooster', label: '鸡', sampleYear: 2029 },
  { id: 'dog', label: '狗', sampleYear: 2030 },
  { id: 'pig', label: '猪', sampleYear: 2031 },
]

export function getZodiacForYear(year: number): ZodiacOption {
  const index = (((year - 4) % 12) + 12) % 12
  return ZODIAC_OPTIONS[index] ?? ZODIAC_OPTIONS[0]!
}

export function getShanghaiToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const year = parts.find((p) => p.type === 'year')?.value ?? '1970'
  const month = parts.find((p) => p.type === 'month')?.value ?? '01'
  const day = parts.find((p) => p.type === 'day')?.value ?? '01'
  return `${year}-${month}-${day}`
}

export function isValidMonthDay(mmdd: string): boolean {
  const match = /^(\d{2})-(\d{2})$/.exec(mmdd.trim())
  if (!match) return false
  const month = Number(match[1])
  const day = Number(match[2])
  if (month < 1 || month > 12 || day < 1) return false
  return day <= new Date(Date.UTC(2024, month, 0)).getUTCDate()
}

export function isValidYmd(ymd: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim())
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1) return false
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function buildDefaultScheduleForMode(
  skinId: MiniappSkinId,
  mode: 'none' | 'annual' | 'range',
  current: MiniappSkinSchedule | null,
  todayYmd: string = getShanghaiToday(),
): MiniappSkinSchedule | null {
  const defaults = getSkinMeta(skinId).defaultSchedule
  if (mode === 'none') return null
  if (mode === 'annual') {
    return current?.mode === 'annual'
      ? { mode: 'annual', start: current.start, end: current.end }
      : { mode: 'annual', start: defaults.start, end: defaults.end }
  }
  if (current?.mode === 'range') {
    return { mode: 'range', start: current.start, end: current.end }
  }
  const startYear = Number(todayYmd.slice(0, 4))
  const endYear = defaults.start > defaults.end ? startYear + 1 : startYear
  return {
    mode: 'range',
    start: `${startYear}-${defaults.start}`,
    end: `${endYear}-${defaults.end}`,
  }
}

export function isDateInMiniappSchedule(
  schedule: MiniappSkinSchedule | null,
  ymd: string,
): boolean {
  if (!schedule) return false
  if (schedule.mode === 'annual') {
    const mmdd = ymd.slice(5, 10)
    if (schedule.start <= schedule.end) {
      return mmdd >= schedule.start && mmdd <= schedule.end
    }
    return mmdd >= schedule.start || mmdd <= schedule.end
  }
  return ymd >= schedule.start && ymd <= schedule.end
}

function splitAnnualSlices(
  schedule: Extract<MiniappSkinSchedule, { mode: 'annual' }>,
): [string, string][] {
  if (schedule.start <= schedule.end) {
    return [[schedule.start, schedule.end]]
  }
  return [
    [schedule.start, '12-31'],
    ['01-01', schedule.end],
  ]
}

export function doMiniappSchedulesOverlap(
  a: MiniappSkinSchedule | null,
  b: MiniappSkinSchedule | null,
): boolean {
  if (!a || !b) return false
  if (a.mode === 'range' && b.mode === 'range') {
    return a.start <= b.end && b.start <= a.end
  }
  if (a.mode === 'annual' && b.mode === 'annual') {
    const slicesA = splitAnnualSlices(a)
    const slicesB = splitAnnualSlices(b)
    return slicesA.some(([aStart, aEnd]) =>
      slicesB.some(([bStart, bEnd]) => aStart <= bEnd && bStart <= aEnd),
    )
  }
  const annual = a.mode === 'annual' ? a : (b as Extract<MiniappSkinSchedule, { mode: 'annual' }>)
  const range = a.mode === 'range' ? a : (b as Extract<MiniappSkinSchedule, { mode: 'range' }>)
  const startYear = Number(range.start.slice(0, 4))
  const endYear = Number(range.end.slice(0, 4))
  if (endYear - startYear >= 2) return true
  const slices = splitAnnualSlices(annual)
  for (let y = startYear; y <= endYear; y += 1) {
    for (const [s, e] of slices) {
      const aStart = `${y}-${s}`
      const aEnd = `${y}-${e}`
      if (aStart <= range.end && range.start <= aEnd) return true
    }
  }
  return false
}

export function findScheduleOverlaps(
  skins: readonly MiniappSkinConfig[],
  catalog?: MiniappCatalog,
): string[] {
  const warnings: string[] = []
  for (let i = 0; i < skins.length; i += 1) {
    for (let j = i + 1; j < skins.length; j += 1) {
      const first = skins[i]!
      const second = skins[j]!
      if (doMiniappSchedulesOverlap(first.schedule, second.schedule)) {
        const labelI = getSkinLabel(first.id, catalog)
        const labelJ = getSkinLabel(second.id, catalog)
        warnings.push(
          `「${labelI}」与「${labelJ}」的定时窗口存在重叠，重叠日期将优先命中「${labelI}」`,
        )
      }
    }
  }
  return warnings
}

export function resolvePreviewSkin(
  config: MiniappHomeConfig,
  ymd: string,
): {
  id: MiniappSkinId
  reason: 'forced' | 'schedule' | 'default'
  skin: MiniappSkinConfig | null
} {
  const byId = new Map(config.skins.map((s) => [s.id, s]))
  if (config.forceSkin && byId.has(config.forceSkin)) {
    return { id: config.forceSkin, reason: 'forced', skin: byId.get(config.forceSkin) ?? null }
  }
  const matched = config.skins.find((s) => isDateInMiniappSchedule(s.schedule, ymd))
  if (matched) {
    return { id: matched.id, reason: 'schedule', skin: matched }
  }
  const fallback = byId.get(config.defaultSkin) ?? config.skins[0] ?? null
  return { id: fallback?.id ?? 'default', reason: 'default', skin: fallback }
}

/** 首次进入页面时，详细配置默认选中当前真正生效的皮肤：强制 > 今日命中 > 默认 > 第一套 */
export function resolveInitialActiveSkinId(
  config: MiniappHomeConfig,
  activeSkinToday?: MiniappSkinId | null,
): MiniappSkinId {
  const ids = new Set(config.skins.map((s) => s.id))
  const candidates = [config.forceSkin, activeSkinToday, config.defaultSkin]
  for (const id of candidates) {
    if (id && ids.has(id)) return id
  }
  return config.skins[0]?.id ?? 'default'
}

export function cloneMiniappConfig(config: MiniappHomeConfig): MiniappHomeConfig {
  return {
    defaultSkin: config.defaultSkin,
    forceSkin: config.forceSkin,
    skins: config.skins.map((skin) => ({
      ...skin,
      schedule: skin.schedule ? { ...skin.schedule } : null,
      cards: [...skin.cards],
      easterEgg: skin.easterEgg ? { ...skin.easterEgg } : null,
    })),
  }
}

export function toggleCardInList(cards: string[], cardId: string): string[] {
  if (cards.includes(cardId)) return cards.filter((id) => id !== cardId)
  return [...cards, cardId]
}

export function moveCardInList(cards: string[], cardId: string, direction: -1 | 1): string[] {
  const idx = cards.indexOf(cardId)
  if (idx < 0) return [...cards]
  const target = idx + direction
  if (target < 0 || target >= cards.length) return [...cards]
  const next = [...cards]
  const [item] = next.splice(idx, 1)
  next.splice(target, 0, item!)
  return next
}

export function validateMiniappDraft(
  config: MiniappHomeConfig,
  catalog?: MiniappCatalog,
): string | null {
  if (!config.skins.length) return '至少需要保留一套皮肤配置'
  const ids = new Set(config.skins.map((s) => s.id))
  if (!ids.has(config.defaultSkin)) return '默认皮肤不存在于皮肤列表中'
  if (config.forceSkin && !ids.has(config.forceSkin)) return '强制覆盖皮肤不存在于皮肤列表中'
  for (const skin of config.skins) {
    const label = getSkinLabel(skin.id, catalog)
    const lockedPet = getLockedPetForSkin(skin.id, catalog)
    if (lockedPet && skin.pet !== lockedPet) {
      const petName = getPetLabel(lockedPet, catalog)
      return `${label}已锁定宠物类型为「${petName}」，不可修改`
    }
    if (skin.schedule) {
      if (skin.schedule.mode === 'annual') {
        if (!isValidMonthDay(skin.schedule.start) || !isValidMonthDay(skin.schedule.end)) {
          return `${label}的每年循环日期格式须为有效的 MM-DD`
        }
      } else {
        if (!isValidYmd(skin.schedule.start) || !isValidYmd(skin.schedule.end)) {
          return `${label}的固定区间日期格式须为有效的 YYYY-MM-DD`
        }
        if (skin.schedule.start > skin.schedule.end) {
          return `${label}的固定区间结束日期不能早于开始日期`
        }
      }
    }
    if (
      skin.petYearOverride !== null &&
      (!Number.isInteger(skin.petYearOverride) ||
        skin.petYearOverride < 1900 ||
        skin.petYearOverride > 2100)
    ) {
      return `${label}的测试年份覆盖须在 1900–2100 之间`
    }
    if (skin.easterEgg) {
      if (!skin.easterEgg.id.trim()) return `${label}的彩蛋 ID 不能为空`
      if (!skin.easterEgg.unlockCard.trim()) return `${label}的彩蛋解锁卡片不能为空`
      if (
        !Number.isInteger(skin.easterEgg.triggerTaps) ||
        skin.easterEgg.triggerTaps < 1 ||
        skin.easterEgg.triggerTaps > 20
      ) {
        return `${label}的连点触发次数须在 1–20 之间`
      }
      if (
        !Number.isInteger(skin.easterEgg.windowMs) ||
        skin.easterEgg.windowMs < 600 ||
        skin.easterEgg.windowMs > 10000
      ) {
        return `${label}的连点有效间隔须在 600–10000 毫秒之间`
      }
    }
  }
  return null
}
