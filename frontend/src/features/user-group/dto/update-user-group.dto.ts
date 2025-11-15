import { UserGroupType } from "../types"

export interface UpdateUserGroupDto {
  name?: string
  description?: string
  type?: UserGroupType
  isActive?: boolean
  config?: Record<string, any>
}

