import type { AnalyticsAccount } from '@/api/analytics'

/** A stable display code derived from the existing random browser UUID.
 * Six-character display codes can collide; the UUID remains the actual identity. */
export function guestLabel(visitorId: string) {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'
  let hash = 14695981039346656037n
  for (const char of visitorId)
    hash = BigInt.asUintN(64, (hash ^ BigInt(char.charCodeAt(0))) * 1099511628211n)
  let code = ''
  for (let i = 0; i < 6; i++) {
    code = alphabet[Number(hash % 62n)]! + code
    hash /= 62n
  }
  return `游客${code}`
}
export function visitorLabel(account: AnalyticsAccount | null | undefined, visitorId: string) {
  if (!account) return guestLabel(visitorId)
  return account.displayName && account.displayName !== account.username
    ? `${account.displayName}（${account.username}）`
    : account.username
}
