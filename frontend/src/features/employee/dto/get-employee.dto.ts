import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetEmployeeDto extends PaginatedQuery {
  search?: string
  isActive?: boolean
}
