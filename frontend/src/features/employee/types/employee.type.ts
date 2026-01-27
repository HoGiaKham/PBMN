import type { User } from "@/features/user/types/user.type"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface Employee extends IdentifiableEntity, TimestampedEntity {
  code: string
  fullName: string
  email?: string | null
  phone?: string | null
  address?: string | null
  createdBy: string
  creator?: User
  isActive: boolean
}
