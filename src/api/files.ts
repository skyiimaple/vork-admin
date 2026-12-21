import { api, apiBlob, apiForm } from './client'
import type { Page } from './response'
import type {
  FileGroup,
  FileListQuery,
  FileObject,
  FileUploadInput,
  FileVisibility,
  FileWriteInput,
} from './types'
import { toQuery } from '@/utils/blog'
import { adminFileContentPath } from '@/utils/files'

function asVisibility(value: unknown): FileVisibility {
  return value === 'PUBLIC' ? 'PUBLIC' : 'HIDDEN'
}

export function normalizeFile(raw: Partial<FileObject> & { id: number }): FileObject {
  return {
    id: raw.id,
    name: raw.name ?? '',
    relativePath: raw.relativePath ?? null,
    mimeType: raw.mimeType ?? 'application/octet-stream',
    extension: (raw.extension ?? '').toLowerCase(),
    sizeBytes: Number(raw.sizeBytes ?? 0),
    visibility: asVisibility(raw.visibility),
    folder: raw.folder ?? null,
    createdAt: raw.createdAt ?? null,
    updatedAt: raw.updatedAt ?? null,
    contentPath: raw.contentPath ?? `/api/v1/files/${raw.id}/content`,
    libraryPath: raw.libraryPath ?? null,
    storedName: raw.storedName,
    checksumSha256: raw.checksumSha256,
  }
}

export async function listAdminFiles(query: FileListQuery = {}): Promise<Page<FileObject>> {
  const page = await api<Page<Partial<FileObject> & { id: number }>>(
    `/api/v1/admin/files${toQuery({
      pageIndex: query.pageIndex ?? 1,
      pageSize: query.pageSize ?? 20,
      folder: query.folder,
      q: query.q,
      visibility: query.visibility,
    })}`,
  )
  return {
    ...page,
    list: (page.list ?? []).map((item) => normalizeFile(item)),
  }
}

export async function listAdminFileGroups(): Promise<FileGroup[]> {
  const groups = await api<FileGroup[]>('/api/v1/admin/files/groups')
  return (groups ?? []).map((item) => ({
    folder: item.folder,
    count: Number(item.count ?? 0),
  }))
}

export async function getAdminFile(id: number): Promise<FileObject> {
  const file = await api<Partial<FileObject> & { id: number }>(`/api/v1/admin/files/${id}`)
  return normalizeFile(file)
}

export function uploadAdminFile(input: FileUploadInput): Promise<FileObject> {
  const body = new FormData()
  if (input.name?.trim()) body.append('name', input.name.trim())
  if (input.folder?.trim()) body.append('folder', input.folder.trim())
  if (input.relativePath?.trim()) body.append('relativePath', input.relativePath.trim())
  if (input.visibility) body.append('visibility', input.visibility)
  body.append('file', input.file)
  return apiForm<Partial<FileObject> & { id: number }>('/api/v1/admin/files', body).then((file) =>
    normalizeFile(file),
  )
}

export function updateAdminFile(id: number, body: FileWriteInput): Promise<FileObject> {
  return api<Partial<FileObject> & { id: number }>(`/api/v1/admin/files/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  }).then((file) => normalizeFile(file))
}

export function deleteAdminFile(id: number) {
  return api<null>(`/api/v1/admin/files/${id}`, { method: 'DELETE' })
}

export function fetchAdminFileContent(id: number) {
  return apiBlob(adminFileContentPath(id))
}
