import { describe, expect, it } from 'vitest'
import type { MiniappHomeConfig } from '@/api/miniapp'
import {
  cloneMiniappConfig,
  enforceLockedSkinPets,
  getLockedPetForSkin,
  getZodiacForYear,
  isDateInMiniappSchedule,
  moveCardInList,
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

  it('validates draft configurations and reports readable errors', () => {
    expect(validateMiniappDraft(baseConfig)).toBeNull()

    const badAnnual = cloneMiniappConfig(baseConfig)
    badAnnual.skins[1]!.schedule = { mode: 'annual', start: '02-31', end: '03-01' }
    expect(validateMiniappDraft(badAnnual)).toContain('MM-DD')

    const invertedRange = cloneMiniappConfig(baseConfig)
    invertedRange.skins[1]!.schedule = { mode: 'range', start: '2026-12-29', end: '2026-12-10' }
    expect(validateMiniappDraft(invertedRange)).toContain('早于')

    const badTaps = cloneMiniappConfig(baseConfig)
    badTaps.skins[1]!.easterEgg!.triggerTaps = 99
    expect(validateMiniappDraft(badTaps)).toContain('1–20')
  })

  it('locks pet type for limited-time winter-snow skin', () => {
    expect(getLockedPetForSkin('default')).toBeNull()
    expect(getLockedPetForSkin('winter-snow')).toBe('snowman')

    const wrongPet = cloneMiniappConfig(baseConfig)
    wrongPet.skins[1]!.pet = 'zodiac'
    wrongPet.skins[1]!.petYearOverride = 2024
    expect(validateMiniappDraft(wrongPet)).toContain('圣诞雪人')

    const healed = enforceLockedSkinPets(wrongPet)
    expect(healed.skins[1]!.pet).toBe('snowman')
    expect(healed.skins[1]!.petYearOverride).toBeNull()
  })
})
