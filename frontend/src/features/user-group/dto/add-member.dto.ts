import { UserGroupRole } from "../types"

export interface AddMemberDto {
  userId: string
  role?: UserGroupRole
}

