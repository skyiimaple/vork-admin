export function suggestSlug(title: string) {
  return title
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160)
}

export function parseTags(value: string) {
  const seen = new Set<string>()
  for (const part of value.split(/[,，]/)) {
    const tag = part.trim()
    if (tag) seen.add(tag)
  }
  return [...seen]
}
