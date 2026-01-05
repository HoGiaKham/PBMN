import type { PaginatedQuery } from "@/lib/shared/types"

export interface FilterUserRequestDto extends PaginatedQuery {
  username?: string | undefined
  includeGroups?: boolean | undefined
  isActive?: boolean | undefined
  roleId?: string | undefined
  groupId?: string | undefined
}

export interface GetAllUsersRequestDto {
  username?: string | undefined
  includeGroups?: boolean | undefined
  isActive?: boolean | undefined
  roleId?: string | undefined
  groupId?: string | undefined
}
