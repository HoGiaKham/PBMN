import type { IdentifiableEntity } from "@/lib/shared/types"

export interface AuthenticatedUser extends IdentifiableEntity {
  username: string
  fullName: string
  roles: string[]
  permissions: string[]
}
