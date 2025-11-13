import { PaginatedQuery } from "@/lib/shared/types"

export interface FilterUserRequestDto extends PaginatedQuery {
  username?: string | undefined
}
