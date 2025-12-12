import type { Permission } from "@/features/permission/types"

export interface Role {
  id: string
  name: string
  description?: string
  permissions?: Permission[]
}
