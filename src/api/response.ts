import type { ApiResponse, PageData } from '@telosia/vork-sdk'

export type Envelope<T> = ApiResponse<T>
export type Page<T> = PageData<T>

export function unwrap<T>(value: Envelope<T>): T {
  if (value.success !== true) throw new Error(value.message || '请求失败')
  return value.data
}

// Users, roles, permissions and menus still search across the complete collection.
// Article lists use server-side pagination and must not collect every page.
export async function collectPages<T>(
  request: (pageIndex: number, pageSize: number) => Promise<Page<T>>,
): Promise<T[]> {
  const list: T[] = []
  let pageIndex = 1
  for (;;) {
    const page = await request(pageIndex, 100)
    if (!Array.isArray(page.list) || page.pageIndex !== pageIndex || page.pageSize <= 0) {
      throw new Error('列表分页响应无效')
    }
    list.push(...page.list)
    if (list.length >= page.total) return list
    if (page.list.length === 0) throw new Error('列表分页响应不完整')
    pageIndex += 1
  }
}
