import { useMemo } from "react"
import {
  getPermissions,
  hasPermission,
  hasAnyPermission,
  hasAllPermissions,
  hasPermissionPrefix,
  getPermissionsByPrefix,
} from "@/lib/shared/permissions-storage"

/**
 * React hook to access user permissions
 * Returns permission checking utilities and current permissions list
 */
export function usePermissions() {
  const permissions = useMemo(() => getPermissions(), [])

  return {
    /**
     * Array of all user permissions
     */
    permissions,
    
    /**
     * Check if user has a specific permission
     */
    hasPermission: (permission: string) => hasPermission(permission),
    
    /**
     * Check if user has any of the specified permissions
     */
    hasAnyPermission: (permissions: string[]) => hasAnyPermission(permissions),
    
    /**
     * Check if user has all of the specified permissions
     */
    hasAllPermissions: (permissions: string[]) => hasAllPermissions(permissions),
    
    /**
     * Check if user has permission by prefix
     */
    hasPermissionPrefix: (prefix: string) => hasPermissionPrefix(prefix),
    
    /**
     * Get all permissions that start with a specific prefix
     */
    getPermissionsByPrefix: (prefix: string) => getPermissionsByPrefix(prefix),
  }
}

