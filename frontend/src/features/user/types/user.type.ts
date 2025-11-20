import { Role } from "@/features/role/types"
import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface UserGroup {
  id: string
  name: string
  type: string
}

export interface User extends IdentifiableEntity, TimestampedEntity {
  username: string
  fullName: string
  password?: string
  isActive: boolean
  deletedAt: string | null
  roles: Role[]
  groups?: UserGroup[]
}
