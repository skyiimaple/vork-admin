import { expect, it } from 'vitest'
import { regionLabel } from './analytics'

it('renders country, province and city in Chinese', () => {
  expect(regionLabel({ country: 'CN', region: 'GD', city: 'Guangzhou' })).toBe('中国 · 广东 · 广州')
  expect(regionLabel({ country: 'CN', region: 'BJ', city: 'Beijing' })).toBe('中国 · 北京')
  expect(regionLabel({ country: 'CN', region: null, city: null })).toBe('中国')
  expect(regionLabel({ country: 'US', region: null, city: null })).toBe('美国')
})
it('handles normalized codes, Chinese names and unmapped places honestly', () => {
  expect(regionLabel({ country: ' cn ', region: ' gd ', city: ' guangzhou ' })).toBe(
    '中国 · 广东 · 广州',
  )
  expect(regionLabel({ country: 'CN', region: '广东', city: '广州' })).toBe('中国 · 广东 · 广州')
  expect(regionLabel({ country: 'CN', region: 'GD', city: 'Unmapped place' })).toBe(
    '中国 · 广东 · 未知城市',
  )
  expect(regionLabel({ country: null, region: null, city: null })).toBe('未知地区')
})

it('keeps stable six-character guest names for anonymous browsers', async () => {
  const { guestLabel } = await import('../utils/visitor-label')
  const id = '12121212-1212-4212-8212-121212121212'
  expect(guestLabel(id)).toMatch(/^游客[0-9A-Za-z]{6}$/)
  expect(guestLabel(id)).toBe(guestLabel(id))
})

it('supports digits, uppercase and lowercase in guest display codes', async () => {
  const { guestLabel } = await import('../utils/visitor-label')
  const codes = Array.from({ length: 50 }, (_, n) =>
    guestLabel(`12121212-1212-4212-8212-${String(n).padStart(12, '0')}`).slice(2),
  )
  expect(codes.every((code) => /^[0-9A-Za-z]{6}$/.test(code))).toBe(true)
  expect(codes.join('')).toMatch(/[A-Z]/)
  expect(codes.join('')).toMatch(/[a-z]/)
  expect(codes.join('')).toMatch(/[0-9]/)
})
