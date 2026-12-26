import { describe, expect, it } from 'vitest'
import type { MiniappHomeConfig } from '@/api/miniapp'
import {
  buildDefaultScheduleForMode,
  cloneMiniappConfig,
  doMiniappSchedulesOverlap,
  enforceLockedSkinPets,
  findScheduleOverlaps,
  getLockedPetForSkin,
  getPetLabel,
  getSkinLabel,
  getZodiacForYear,
  isDateInMiniappSchedule,
  moveCardInList,
  resolveInitialActiveSkinId,
  resolvePreviewSkin,
  toggleCardInList,
  validateMiniappDraft,
} from './miniapp'

const baseConfig: MiniappHomeConfig = {
  defaultSkin: 'default',
  forceSkin: null,
  skins: [
    {
      id: 'default',
      schedule: null,
      pet: 'zodiac',
      petYearOverride: null,
      cards: ['eat', 'verdict'],
      easterEgg: null,
    },
    {
      id: 'winter-snow',
      schedule: { mode: 'annual', start: '12-12', end: '12-27' },
      pet: 'snowman',
      petYearOverride: null,
      cards: ['christmas', 'eat', 'verdict'],
      easterEgg: {
        id: 'redgreen-winter',
        unlockCard: 'redgreen',
        triggerTaps: 3,
        windowMs: 2200,
        hintText: '连续点击有彩蛋哦',
        tapText: '圣诞节快乐呀！',
        unlockText: '解锁啦',
        unlockedTapText: '已解锁',
      },
    },
    {
      id: 'new-year',
      schedule: { mode: 'annual', start: '12-28', end: '01-05' },
      pet: 'lantern',
      petYearOverride: null,
      cards: ['countdown', 'newyear-wish', 'newyear-bingo', 'eat', 'verdict'],
      easterEgg: {
        id: 'time-capsule-2027',
        unlockCard: 'time-capsule',
        triggerTaps: 3,
        windowMs: 2200,
        hintText: '轻点 3 下小灯笼有纪念彩蛋',
        tapText: '元旦快乐！',
        unlockText: '时光船票已启封',
        unlockedTapText: '已就绪',
      },
    },
  ],
}

describe('miniapp utils', () => {
  it('resolves Gregorian zodiacs accurately', () => {
    expect(getZodiacForYear(2024).label).toBe('龙')
    expect(getZodiacForYear(2025).label).toBe('蛇')
    expect(getZodiacForYear(2026).label).toBe('马')
    expect(getZodiacForYear(2027).label).toBe('羊')
  })

  it('handles annual, cross-year annual, and range schedules', () => {
    expect(
      isDateInMiniappSchedule({ mode: 'annual', start: '12-12', end: '12-27' }, '2026-12-25'),
    ).toBe(true)
    expect(
      isDateInMiniappSchedule({ mode: 'annual', start: '12-12', end: '12-27' }, '2026-12-28'),
    ).toBe(false)
    expect(
      isDateInMiniappSchedule({ mode: 'annual', start: '12-20', end: '01-05' }, '2027-01-02'),
    ).toBe(true)
    expect(
      isDateInMiniappSchedule({ mode: 'annual', start: '12-20', end: '01-05' }, '2027-01-06'),
    ).toBe(false)
    expect(
      isDateInMiniappSchedule(
        { mode: 'range', start: '2026-12-10', end: '2026-12-20' },
        '2026-12-15',
      ),
    ).toBe(true)
    expect(
      isDateInMiniappSchedule(
        { mode: 'range', start: '2026-12-10', end: '2026-12-20' },
        '2027-12-15',
      ),
    ).toBe(false)
  })

  it('resolves preview skin respecting forceSkin > schedule > defaultSkin', () => {
    expect(resolvePreviewSkin(baseConfig, '2026-12-25')).toMatchObject({
      id: 'winter-snow',
      reason: 'schedule',
    })
    expect(resolvePreviewSkin(baseConfig, '2026-12-28')).toMatchObject({
      id: 'new-year',
      reason: 'schedule',
    })
    expect(resolvePreviewSkin(baseConfig, '2027-01-03')).toMatchObject({
      id: 'new-year',
      reason: 'schedule',
    })
    expect(resolvePreviewSkin(baseConfig, '2026-06-01')).toMatchObject({
      id: 'default',
      reason: 'default',
    })
    const forced = cloneMiniappConfig(baseConfig)
    forced.forceSkin = 'default'
    expect(resolvePreviewSkin(forced, '2026-12-25')).toMatchObject({
      id: 'default',
      reason: 'forced',
    })
  })

  it('picks the initial detail tab from force > today > default', () => {
    expect(resolveInitialActiveSkinId(baseConfig, 'winter-snow')).toBe('winter-snow')
    expect(resolveInitialActiveSkinId(baseConfig, null)).toBe('default')
    const forced = cloneMiniappConfig(baseConfig)
    forced.forceSkin = 'new-year'
    expect(resolveInitialActiveSkinId(forced, 'winter-snow')).toBe('new-year')
  })

  it('toggles and reorders cards cleanly', () => {
    expect(toggleCardInList(['eat', 'verdict'], 'christmas')).toEqual([
      'eat',
      'verdict',
      'christmas',
    ])
    expect(toggleCardInList(['eat', 'verdict'], 'eat')).toEqual(['verdict'])
    expect(moveCardInList(['christmas', 'eat', 'verdict'], 'eat', -1)).toEqual([
      'eat',
      'christmas',
      'verdict',
    ])
    expect(moveCardInList(['christmas', 'eat', 'verdict'], 'verdict', 1)).toEqual([
      'christmas',
      'eat',
      'verdict',
    ])
  })

  it('validates draft configurations and reports readable errors via metadata map', () => {
    expect(validateMiniappDraft(baseConfig)).toBeNull()

    const badAnnual = cloneMiniappConfig(baseConfig)
    badAnnual.skins[1]!.schedule = { mode: 'annual', start: '02-31', end: '03-01' }
    expect(validateMiniappDraft(badAnnual)).toContain('限时冰雪皮肤')
    expect(validateMiniappDraft(badAnnual)).toContain('MM-DD')

    const invertedRange = cloneMiniappConfig(baseConfig)
    invertedRange.skins[2]!.schedule = { mode: 'range', start: '2026-12-29', end: '2026-12-10' }
    expect(validateMiniappDraft(invertedRange)).toContain('元旦跨年皮肤')
    expect(validateMiniappDraft(invertedRange)).toContain('早于')

    const badTaps = cloneMiniappConfig(baseConfig)
    badTaps.skins[1]!.easterEgg!.triggerTaps = 99
    expect(validateMiniappDraft(badTaps)).toContain('1–20')
  })

  it('locks pet types for limited-time skins and resolves labels from catalog or fallback', () => {
    expect(getLockedPetForSkin('default')).toBeNull()
    expect(getLockedPetForSkin('winter-snow')).toBe('snowman')
    expect(getLockedPetForSkin('new-year')).toBe('lantern')
    expect(getSkinLabel('new-year')).toBe('元旦跨年皮肤')
    expect(getPetLabel('lantern')).toBe('元旦小灯笼')

    const wrongWinterPet = cloneMiniappConfig(baseConfig)
    wrongWinterPet.skins[1]!.pet = 'zodiac'
    wrongWinterPet.skins[1]!.petYearOverride = 2024
    expect(validateMiniappDraft(wrongWinterPet)).toContain('圣诞雪人')

    const healedWinter = enforceLockedSkinPets(wrongWinterPet)
    expect(healedWinter.skins[1]!.pet).toBe('snowman')
    expect(healedWinter.skins[1]!.petYearOverride).toBeNull()

    const wrongNewYearPet = cloneMiniappConfig(baseConfig)
    wrongNewYearPet.skins[2]!.pet = 'snowman'
    expect(validateMiniappDraft(wrongNewYearPet)).toContain('元旦小灯笼')

    const healedNewYear = enforceLockedSkinPets(wrongNewYearPet)
    expect(healedNewYear.skins[2]!.pet).toBe('lantern')
    expect(healedNewYear.skins[2]!.petYearOverride).toBeNull()
  })

  it('builds non-inverted default range schedules including cross-year windows', () => {
    expect(buildDefaultScheduleForMode('new-year', 'range', null, '2026-12-26')).toEqual({
      mode: 'range',
      start: '2026-12-28',
      end: '2027-01-05',
    })
    expect(buildDefaultScheduleForMode('winter-snow', 'range', null, '2026-12-26')).toEqual({
      mode: 'range',
      start: '2026-12-12',
      end: '2026-12-27',
    })
    expect(buildDefaultScheduleForMode('new-year', 'annual', null, '2026-12-26')).toEqual({
      mode: 'annual',
      start: '12-28',
      end: '01-05',
    })
    expect(
      buildDefaultScheduleForMode(
        'new-year',
        'none',
        { mode: 'annual', start: '12-28', end: '01-05' },
        '2026-12-26',
      ),
    ).toBeNull()
  })

  it('detects overlapping schedules across annual and range modes', () => {
    expect(findScheduleOverlaps(baseConfig.skins)).toEqual([])

    const overlapping = cloneMiniappConfig(baseConfig)
    overlapping.skins[1]!.schedule = { mode: 'annual', start: '12-12', end: '12-31' }
    const warnings = findScheduleOverlaps(overlapping.skins)
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('限时冰雪皮肤')
    expect(warnings[0]).toContain('元旦跨年皮肤')
    expect(warnings[0]).toContain('优先命中「限时冰雪皮肤」')

    expect(
      doMiniappSchedulesOverlap(
        { mode: 'annual', start: '12-28', end: '01-05' },
        { mode: 'range', start: '2027-01-01', end: '2027-01-03' },
      ),
    ).toBe(true)
    expect(
      doMiniappSchedulesOverlap(
        { mode: 'annual', start: '12-28', end: '01-05' },
        { mode: 'range', start: '2027-01-06', end: '2027-01-10' },
      ),
    ).toBe(false)
    expect(
      doMiniappSchedulesOverlap(
        { mode: 'range', start: '2026-12-12', end: '2026-12-27' },
        { mode: 'range', start: '2026-12-27', end: '2026-12-30' },
      ),
    ).toBe(true)
    expect(
      doMiniappSchedulesOverlap(
        { mode: 'range', start: '2026-12-12', end: '2026-12-27' },
        { mode: 'range', start: '2026-12-28', end: '2027-01-05' },
      ),
    ).toBe(false)
  })
})
