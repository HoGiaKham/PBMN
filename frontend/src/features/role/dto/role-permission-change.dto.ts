export interface RolePermissionChange {
  roleId: string
  permissionId: string
  type: "add" | "remove"
}
