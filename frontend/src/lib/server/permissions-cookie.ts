/**
 * Helper functions to manage permissions cookie for middleware access
 */

/**
 * Set permissions in cookie (for middleware to read)
 * Cookie is set with HttpOnly=false so it can be read by middleware
 */
export function setPermissionsCookie(permissions: string[]): void {
  if (typeof document === "undefined") return

  const permissionsJson = JSON.stringify(permissions)
  const encoded = encodeURIComponent(permissionsJson)
  
  // Set cookie with same expiration as auth_token (7 days default)
  const maxAge = 7 * 24 * 60 * 60 // 7 days in seconds
  document.cookie = `user_permissions=${encoded}; path=/; max-age=${maxAge}; SameSite=Lax`
}

/**
 * Clear permissions cookie
 */
export function clearPermissionsCookie(): void {
  if (typeof document === "undefined") return
  document.cookie = "user_permissions=; path=/; max-age=0; SameSite=Lax"
}

