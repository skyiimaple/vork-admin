import type { FileVisibility } from '@/api/types'

export const FILE_MAX_BYTES = 20 * 1024 * 1024

export const ALLOWED_FILE_EXTENSIONS = [
  'txt',
  'md',
  'markdown',
  'html',
  'htm',
  'pdf',
  'json',
  'css',
  'csv',
  'py',
  'vue',
  'zip',
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'svg',
  'webm',
  'mp4',
] as const

export type AllowedFileExtension = (typeof ALLOWED_FILE_EXTENSIONS)[number]
export type FilePreviewKind = 'image' | 'video' | 'markdown' | 'text' | 'html' | 'pdf' | 'download'

export const FILE_ACCEPT = ALLOWED_FILE_EXTENSIONS.map((ext) => `.${ext}`).join(',')
export const IMAGE_ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.svg'

export const VISIBILITY_LABELS: Record<FileVisibility, string> = {
  PUBLIC: '公开',
  HIDDEN: '隐藏',
}

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'])
const VIDEO_EXTENSIONS = new Set(['webm', 'mp4'])
const MARKDOWN_EXTENSIONS = new Set(['md', 'markdown'])
const TEXT_EXTENSIONS = new Set(['txt', 'json', 'css', 'csv', 'py', 'vue'])
const HTML_EXTENSIONS = new Set(['html', 'htm'])

export function fileExtension(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? ''
  const index = base.lastIndexOf('.')
  if (index <= 0 || index === base.length - 1) return ''
  return base.slice(index + 1).toLowerCase()
}

export function isAllowedFileExtension(extension: string): extension is AllowedFileExtension {
  return (ALLOWED_FILE_EXTENSIONS as readonly string[]).includes(extension)
}

export function previewKind(extension: string): FilePreviewKind {
  const ext = extension.toLowerCase()
  if (IMAGE_EXTENSIONS.has(ext)) return 'image'
  if (VIDEO_EXTENSIONS.has(ext)) return 'video'
  if (MARKDOWN_EXTENSIONS.has(ext)) return 'markdown'
  if (TEXT_EXTENSIONS.has(ext)) return 'text'
  if (HTML_EXTENSIONS.has(ext)) return 'html'
  if (ext === 'pdf') return 'pdf'
  return 'download'
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(bytes < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

export function visibilityLabel(value: string | null | undefined): string {
  return value === 'PUBLIC' ? VISIBILITY_LABELS.PUBLIC : VISIBILITY_LABELS.HIDDEN
}

export function validateUploadFile(file: File): string | null {
  const extension = fileExtension(file.name)
  if (!isAllowedFileExtension(extension)) {
    return `不支持的文件类型: ${extension || 'unknown'}`
  }
  if (!file.size) return '不能上传空文件'
  if (file.size > FILE_MAX_BYTES) return '文件超过大小限制'
  return null
}

export function validateImageUploadFile(file: File): string | null {
  const baseError = validateUploadFile(file)
  if (baseError) return baseError
  if (previewKind(fileExtension(file.name)) !== 'image') {
    return '仅支持上传 PNG、JPG、WEBP、GIF 或 SVG 图片'
  }
  return null
}

export function resolvePublicMediaUrl(url: string | null | undefined, base = ''): string {
  const trimmed = (url ?? '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('/api/')) return `${base.replace(/\/$/, '')}${trimmed}`
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed
  return ''
}

export function adminFileContentPath(id: number): string {
  return `/api/v1/admin/files/${id}/content`
}
