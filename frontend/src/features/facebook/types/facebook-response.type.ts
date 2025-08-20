export interface FacebookResponse<T> {
  data: T[]
  paging?: {
    next?: string
    cursors?: {
      before?: string
      after?: string
    }
  }
}
