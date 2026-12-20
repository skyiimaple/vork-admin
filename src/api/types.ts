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

export interface Post {
  id: number
  slug: string
  title: string
  summary: string
  bodyMarkdown: string
  category: string
  tags: string[]
  status: 'DRAFT' | 'PUBLISHED'
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  authorName: string
}

export interface PostInput {
  slug: string
  title: string
  summary: string
  bodyMarkdown: string
  category: string
  tags: string[]
  status: 'DRAFT' | 'PUBLISHED'
  publishedAt?: string | null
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
