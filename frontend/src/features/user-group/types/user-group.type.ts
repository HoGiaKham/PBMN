import type { User } from "@/features/user/types/user.type"
import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export enum UserGroupType {
  DIGITAL_MARKETING = "digital_marketing",
  SALE = "sale",
  CUSTOMER_SERVICE = "customer_service",
  HR = "hr",
  ADMIN = "admin",
  SUPPORT = "support",
  FINANCE = "finance",
  OPERATIONS = "operations",
  OTHER = "other",
}

export enum UserGroupRole {
  LEAD = "lead",
  MEMBER = "member",
  MANAGER = "manager",
}

export interface UserGroup extends IdentifiableEntity, TimestampedEntity {
  name: string
  description?: string | null
  type: UserGroupType
  createdBy: string
  creator?: User
  isActive: boolean
  config?: Record<string, any> | null
  members?: UserGroupMember[]
}

export interface UserGroupMember extends IdentifiableEntity, TimestampedEntity {
  groupId: string
  group?: UserGroup
  userId: string
  user?: User
  role: UserGroupRole
  addedBy?: string | null
  addedByUser?: User | null
}
