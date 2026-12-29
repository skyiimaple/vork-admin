export interface RoleRef {
  id: number
  code: string
  name: string
}

export interface User {
  id: number
  username: string
  displayName: string
  role: 'ADMIN' | 'EDITOR' | 'MEMBER'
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
  viewCount?: number
  likeCount?: number
  commentCount?: number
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

export type AssetsVisibility = 'public' | 'private'

export interface PublicAssetUploadInput {
  file: File
  folder?: string
  key?: string
  visibility?: AssetsVisibility
  bizType?: string
  bizId?: string
}

export interface PublicAssetUploadResult {
  id: string
  key: string
  url: string
  originalName: string
  mimeType: string
  sizeBytes: number
  visibility?: AssetsVisibility
  storage?: 'vork-assets' | 'local-files'
}

export interface AssetsObjectRecord {
  id: string
  key: string
  visibility: AssetsVisibility
  originalName: string
  mimeType: string
  sizeBytes: number
  checksumSha256?: string
  bizType: string | null
  bizId: string | null
  uploadedBy: string | null
  url: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface AssetsListQuery {
  pageIndex?: number
  pageSize?: number
  visibility?: AssetsVisibility
  prefix?: string
  bizType?: string
  bizId?: string
  q?: string
}

export interface AssetsListPage {
  configured: boolean
  list: AssetsObjectRecord[]
  total: number
  pageIndex: number
  pageSize: number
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

export interface PostMetaPatch {
  contentType?: PostContentType
  publishedAt?: string | null
  status?: PostStatus
  featured?: boolean
}

export interface ArchiveYearSummary {
  year: number
  count: number
  draftCount: number
  hidden: boolean
}

export interface BlogWorkRecord {
  id: number
  code: string
  category: string
  badge: string
  title: string
  summary: string
  metrics: string[]
  bullets: string[]
  proof: string
  stack: string[]
  linkUrl: string
  linkType: 'external' | 'internal'
  sortOrder: number
  visible: boolean
  createdAt: string | null
  updatedAt: string | null
}

export interface BlogBookmarkRecord {
  id: number
  name: string
  description: string
  url: string
  category: string
  added: string
  sortOrder: number
  visible: boolean
  createdAt: string | null
  updatedAt: string | null
}

export interface BlogPrincipleItem {
  title: string
  description: string
}

export interface BlogEcosystemItem {
  name: string
  tag: string
  description: string
  url: string
}

export interface BlogProfileRecord {
  author: string
  role: string
  email: string
  bio: string
  aboutIntro: string
  aboutStatus: string
  aboutTagline: string
  nowUpdatedAt: string
  nowItems: string[]
  principles: BlogPrincipleItem[]
  ecosystemItems: BlogEcosystemItem[]
  offlineTags: string[]
  offlineNote: string
  avatarUrl: string
  miniappQrUrl: string
  miniappQrLabel: string
  wechatQrUrl: string
  wechatQrLabel: string
  metrics: Array<{ value: string; label: string }>
  techStackGroups: Array<{ label: string; items: string[] }>
  capabilityMatrix: Array<{ title: string; items: string[] }>
  engineeringTimeline: Array<{ period: string; title: string; description: string }>
  githubUrl: string
  toolboxUrl: string
  svgUrl: string
  uiUrl: string
}

export interface BlogNavItem {
  label: string
  path: string
  external: boolean
  visible: boolean
}

export interface BlogHeaderLink {
  label: string
  url: string
  iconType: 'icon' | 'motion'
  icon: string
  visible: boolean
  external: boolean
}

export interface BlogConfigRecord {
  commentRequireReview: boolean
  archiveSubtitle: string
  archiveHiddenYears: number[]
  navItems: BlogNavItem[]
  headerLinks: BlogHeaderLink[]
}

export interface BlogCommentRecord {
  id: number
  postId: number
  postTitle: string
  postSlug: string
  parentId: number | null
  replyTo: string | null
  author: string
  role: string | null
  content: string
  status: 'VISIBLE' | 'PENDING' | 'HIDDEN'
  likes: number
  createdAt: string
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
