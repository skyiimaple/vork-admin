import { api } from './client'

export interface MediaSvgSummary {
  id: number
  code: string
  title: string
  category: string
  createdAt: string
  updatedAt: string
}

export interface MediaSvgDetail extends MediaSvgSummary {
  sanitizedSvg: string
}

export function listAdminSvgs(category?: string) {
  const qs = category ? `?category=${encodeURIComponent(category)}` : ''
  return api<MediaSvgDetail[]>(`/api/v1/admin/media/svgs${qs}`)
}

export function createAdminSvg(payload: {
  code: string
  title: string
  category: string
  svgMarkup: string
}) {
  return api<MediaSvgDetail>('/api/v1/admin/media/svgs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateAdminSvg(
  id: number,
  payload: Partial<{ title: string; category: string; svgMarkup: string }>,
) {
  return api<MediaSvgDetail>(`/api/v1/admin/media/svgs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export function deleteAdminSvg(id: number) {
  return api<null>(`/api/v1/admin/media/svgs/${id}`, { method: 'DELETE' })
}
