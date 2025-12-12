import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetFilesDto extends PaginatedQuery {
  destination?: string
}
