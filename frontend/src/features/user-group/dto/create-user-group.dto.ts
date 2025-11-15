import { UserGroupType } from "../types"

export interface CreateUserGroupDto {
  name: string
  description?: string
  type: UserGroupType
  isActive?: boolean
  config?: Record<string, any>
}

