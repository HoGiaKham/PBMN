/**
 * In-memory cache cho user permissions
 * Cache permissions theo user ID để giảm DB calls
 * 
 * Note: Middleware chạy ở edge runtime, không thể share cache giữa requests
 * Cache này chỉ hoạt động trong cùng một request/response cycle
 * 
 * TODO: Nếu cần cache giữa requests, cần dùng Redis hoặc external cache service
 */

interface PermissionsCacheEntry {
  permissions: string[]
  timestamp: number
}

class PermissionsCache {
  private cache: Map<string, PermissionsCacheEntry>
  private readonly CACHE_DURATION = 1000 * 60 * 5 // 5 minutes
  private readonly MAX_ENTRIES = 1000

  constructor() {
    this.cache = new Map()
  }

  /**
   * Get permissions from cache by user ID
   */
  get(userId: string): string[] | null {
    const cached = this.cache.get(userId)

    if (!cached) {
      return null
    }

    // Check if expired
    if (Date.now() - cached.timestamp > this.CACHE_DURATION) {
      this.cache.delete(userId)
      return null
    }

    return cached.permissions
  }

  /**
   * Set permissions in cache
   */
  set(userId: string, permissions: string[]): void {
    // Remove oldest entries if cache is full
    if (this.cache.size >= this.MAX_ENTRIES) {
      const firstKey = this.cache.keys().next().value
      if (firstKey) {
        this.cache.delete(firstKey)
      }
    }

    this.cache.set(userId, {
      permissions,
      timestamp: Date.now(),
    })
  }

  /**
   * Clear cache for a specific user
   */
  delete(userId: string): boolean {
    return this.cache.delete(userId)
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size
  }
}

// Singleton instance
export const permissionsCache = new PermissionsCache()

