/**
 * JWT utility functions for frontend
 * Decode JWT token to get user information
 */

import { decodeJwt } from "jose"

export interface JWTPayload {
  sub: string
  username: string
  fullName?: string
  roles?: string[]
  permissions?: string[]
  iat?: number
  exp?: number
}

/**
 * Decode JWT token to get payload
 * @param token - JWT token string
 * @returns Decoded payload or null if invalid
 */
export function decodeToken(token: string): JWTPayload | null {
  try {
    const decoded = decodeJwt(token)
    // Convert jose JWTPayload to our custom JWTPayload type
    return decoded as unknown as JWTPayload
  } catch {
    return null
  }
}

/**
 * Get user info from JWT token
 * @param token - JWT token string
 * @returns User info object or null if invalid
 */
export function getUserFromToken(token: string): {
  id: string
  username: string
  fullName?: string
  roles: string[]
  permissions: string[]
} | null {
  const payload = decodeToken(token)
  if (!payload || !payload.sub) {
    return null
  }

  return {
    id: payload.sub,
    username: payload.username,
    fullName: payload.fullName,
    roles: payload.roles || [],
    permissions: payload.permissions || [],
  }
}

/**
 * Get permissions from JWT token
 * @param token - JWT token string
 * @returns Array of permissions or empty array
 */
export function getPermissionsFromToken(token: string): string[] {
  const payload = decodeToken(token)
  return payload?.permissions || []
}

/**
 * Get roles from JWT token
 * @param token - JWT token string
 * @returns Array of roles or empty array
 */
export function getRolesFromToken(token: string): string[] {
  const payload = decodeToken(token)
  return payload?.roles || []
}

/**
 * Check if token is expired
 * @param token - JWT token string
 * @returns true if expired, false otherwise
 */
export function isTokenExpired(token: string): boolean {
  const payload = decodeToken(token)
  if (!payload || !payload.exp) {
    return true
  }

  const currentTime = Math.floor(Date.now() / 1000)
  return payload.exp < currentTime
}

