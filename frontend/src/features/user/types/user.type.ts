import type { Role } from "@/features/role/types"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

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
