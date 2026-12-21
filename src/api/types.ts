export interface RoleRef {
  id: number
  code: string
  name: string
}

export interface User {
  id: number
  username: string
  displayName: string
  role: 'ADMIN' | 'EDITOR'
  email: string | null
  enabled: boolean
  roles: RoleRef[]
  permissions: string[]
  createdAt: string
  lastLoginAt?: string | null
  previousLoginAt?: string | null
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: User
}

export interface SetupResponse {
  registrationOpen: boolean
}

export type PostStatus = 'DRAFT' | 'PUBLISHED'
export type PostSource = 'MANUAL' | 'AI'
export type PostContentType = 'DEEP_DIVE' | 'AI_BRIEF' | 'WEEKLY_DIGEST'
export type ArticleScope = 'article:list' | 'article:write' | 'article:publish'

export interface PostSummary {
  id: number
  slug: string
  title: string
  summary: string
  category: string
  tags: string[]
  status: PostStatus
  publishedAt: string | null
  createdAt: string | null
  updatedAt: string | null
  authorName: string
  source: PostSource
  sourceUrls: string[]
  contentType: PostContentType
  featured: boolean
}

export interface Post extends PostSummary {
  bodyMarkdown: string
}

export interface PostInput {
  slug: string
  title: string
  summary: string
  bodyMarkdown: string
  category: string
  tags: string[]
  status: PostStatus
  publishedAt?: string | null
  source?: PostSource
  sourceUrls?: string[]
  contentType?: PostContentType
  featured?: boolean
  idempotencyKey?: string
  upsert?: boolean
}

export interface PostListQuery {
  pageIndex?: number
  pageSize?: number
  status?: PostStatus
  category?: string
  tag?: string
  contentType?: PostContentType
  featured?: boolean
  q?: string
  from?: string
  to?: string
  source?: PostSource
}

export interface Category {
  id: number
  name: string
  slug: string
  description: string | null
  sortOrder: number
  enabled: boolean
  createdAt: string
  updatedAt: string
}

export interface CategoryInput {
  name: string
  slug?: string
  description?: string | null
  sortOrder?: number
  enabled?: boolean
}

export interface PublishToken {
  id: number
  name: string
  tokenPrefix: string
  scopes: ArticleScope[]
  expiresAt: string | null
  revokedAt: string | null
  lastUsedAt: string | null
  createdBy: number | null
  createdAt: string
  updatedAt: string
}

export interface PublishTokenCreated extends PublishToken {
  plainToken: string
}

export interface PublishTokenInput {
  name: string
  scopes?: ArticleScope[]
  expiresAt?: string | null
}

export interface ArticleAuditLog {
  id: number
  actorType: 'USER' | 'TOKEN'
  actorId: number | null
  action: 'CREATE' | 'UPDATE' | 'PUBLISH' | 'DELETE'
  postId: number | null
  postSlug: string | null
  summary: Record<string, unknown>
  createdAt: string | null
}

export interface AuditLogQuery {
  pageIndex?: number
  pageSize?: number
  postId?: number
}

export type FileVisibility = 'PUBLIC' | 'HIDDEN'

export interface FileObject {
  id: number
  name: string
  relativePath: string | null
  mimeType: string
  extension: string
  sizeBytes: number
  visibility: FileVisibility
  folder: string | null
  createdAt: string | null
  updatedAt: string | null
  contentPath: string
  libraryPath: string | null
  storedName?: string
  checksumSha256?: string
}

export interface FileGroup {
  folder: string
  count: number
}

export interface FileListQuery {
  pageIndex?: number
  pageSize?: number
  folder?: string
  q?: string
  visibility?: FileVisibility
}

export interface FileWriteInput {
  name?: string
  folder?: string | null
  relativePath?: string | null
  visibility?: FileVisibility
}

export interface FileUploadInput extends FileWriteInput {
  file: File
}

export interface RoleRecord {
  id: number
  name: string
  code: string
  description: string | null
  builtin: boolean
  userCount: number
  permissionSummary: string
  permissionIds: number[]
  permissionCodes: string[]
  updatedAt: string
}

export interface PermissionRecord {
  id: number
  name: string
  code: string
  group: string
  description: string | null
}

export interface MenuRecord {
  id: number
  parentId: number | null
  title: string
  route: string | null
  type: 'DIRECTORY' | 'MENU' | 'BUTTON'
  permissionCode: string | null
  icon: string | null
  sortOrder: number
  visible: boolean
  depth: number
}

export interface MenuNode {
  id: number
  title: string
  route: string | null
  type: 'DIRECTORY' | 'MENU' | 'BUTTON'
  icon: string | null
  permissionCode: string | null
  sortOrder: number
  children: MenuNode[]
}
