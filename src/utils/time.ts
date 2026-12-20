export function formatShanghai(value: string | null) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
}

export function toShanghaiInput(value: string | null) {
  if (!value) return ''
  const formatted = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value))
  return formatted.replace(' ', 'T')
}

export function fromShanghaiInput(value: string) {
  if (!value) return null
  return `${value.length === 16 ? `${value}:00` : value}+08:00`
}
