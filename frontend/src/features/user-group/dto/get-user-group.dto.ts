import { UserGroupType } from "../types"

export interface GetUserGroupDto {
  page?: number
  limit?: number
  type?: UserGroupType | string
  isActive?: boolean
  search?: string
}

