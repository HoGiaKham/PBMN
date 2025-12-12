import type { FacebookResponse } from "@/features/facebook/types"

// Helper: rút cursor kế tiếp từ trang hiện tại
export function getNextCursor(page: FacebookResponse<any>): string | undefined {
  // ưu tiên paging.cursors.after; fallback paging.next (nếu BE trả thẳng token/URL)
  return page.paging?.cursors?.after || page.paging?.next || undefined
}
