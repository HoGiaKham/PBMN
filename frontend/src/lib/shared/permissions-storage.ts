/**
 * Permission and role storage utilities
 * Stores permissions and roles in localStorage for frontend access
 * Data is synced with auth token lifecycle
 */

const PERMISSIONS_STORAGE_KEY = "user_permissions"
const ROLES_STORAGE_KEY = "user_roles"

/**
 * Set permissions in localStorage
 * @param permissions - Array of permission strings
 */
export function setPermissions(permissions: string[]): void {
  if (typeof window === "undefined") return

  try {
    const permissionsJson = JSON.stringify(permissions)
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, permissionsJson)
  } catch (error) {
    console.error("Failed to save permissions to localStorage:", error)
  }
}

/**
 * Get permissions from localStorage
 * @returns Array of permission strings, or empty array if not found
 */
export function getPermissions(): string[] {
  if (typeof window === "undefined") return []

  try {
    const permissionsJson = localStorage.getItem(PERMISSIONS_STORAGE_KEY)
    if (!permissionsJson) return []

    const permissions = JSON.parse(permissionsJson)
    return Array.isArray(permissions) ? permissions : []
  } catch (error) {
    console.error("Failed to read permissions from localStorage:", error)
    return []
  }
}

/**
 * Clear permissions from localStorage
 * Should be called on logout or when auth token is cleared
 */
export function clearPermissions(): void {
  if (typeof window === "undefined") return

  try {
    localStorage.removeItem(PERMISSIONS_STORAGE_KEY)
  } catch (error) {
    console.error("Failed to clear permissions from localStorage:", error)
  }
}

/**
 * Check if user has a specific permission
 * @param permission - Permission string to check
 * @returns true if user has the permission, false otherwise
 */
export function hasPermission(permission: string): boolean {
  const permissions = getPermissions()
  return permissions.includes(permission)
}

/**
 * Check if user has any of the specified permissions
 * @param permissions - Array of permission strings to check
 * @returns true if user has at least one of the permissions, false otherwise
 */
export function hasAnyPermission(permissions: string[]): boolean {
  const userPermissions = getPermissions()
  return permissions.some((permission) => userPermissions.includes(permission))
}

/**
 * Check if user has all of the specified permissions
 * @param permissions - Array of permission strings to check
 * @returns true if user has all of the permissions, false otherwise
 */
export function hasAllPermissions(permissions: string[]): boolean {
  const userPermissions = getPermissions()
  return permissions.every((permission) => userPermissions.includes(permission))
}

/**
 * Check if user has permission by prefix (e.g., "main.order" matches "main.order.list", "main.order.create", etc.)
 * @param prefix - Permission prefix to check
 * @returns true if user has any permission starting with the prefix, false otherwise
 */
export function hasPermissionPrefix(prefix: string): boolean {
  const permissions = getPermissions()
  return permissions.some((permission) => permission.startsWith(prefix))
}

/**
 * Get all permissions that start with a specific prefix
 * @param prefix - Permission prefix to filter by
 * @returns Array of permissions matching the prefix
 */
export function getPermissionsByPrefix(prefix: string): string[] {
  const permissions = getPermissions()
  return permissions.filter((permission) => permission.startsWith(prefix))
}

/**
 * Set roles in localStorage
 * @param roles - Array of role strings
 */
export function setRoles(roles: string[]): void {
  if (typeof window === "undefined") return

  try {
    const rolesJson = JSON.stringify(roles)
    localStorage.setItem(ROLES_STORAGE_KEY, rolesJson)
  } catch (error) {
    console.error("Failed to save roles to localStorage:", error)
  }
}

/**
 * Get roles from localStorage
 * @returns Array of role strings, or empty array if not found
 */
export function getRoles(): string[] {
  if (typeof window === "undefined") return []

  try {
    const rolesJson = localStorage.getItem(ROLES_STORAGE_KEY)
    if (!rolesJson) return []

    const roles = JSON.parse(rolesJson)
    return Array.isArray(roles) ? roles : []
  } catch (error) {
    console.error("Failed to read roles from localStorage:", error)
    return []
  }
}

/**
 * Clear roles from localStorage
 * Should be called on logout or when auth token is cleared
 */
export function clearRoles(): void {
  if (typeof window === "undefined") return

  try {
    localStorage.removeItem(ROLES_STORAGE_KEY)
  } catch (error) {
    console.error("Failed to clear roles from localStorage:", error)
  }
}

/**
 * Check if user has a specific role
 * @param role - Role string to check
 * @returns true if user has the role, false otherwise
 */
export function hasRole(role: string): boolean {
  const roles = getRoles()
  return roles.includes(role)
}

/**
 * Check if user has any of the specified roles
 * @param roles - Array of role strings to check
 * @returns true if user has at least one of the roles, false otherwise
 */
export function hasAnyRole(roles: string[]): boolean {
  const userRoles = getRoles()
  return roles.some((role) => userRoles.includes(role))
}

/**
 * Clear both permissions and roles from localStorage
 * Should be called on logout
 */
export function clearAuthData(): void {
  clearPermissions()
  clearRoles()
}

