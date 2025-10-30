/**
 * Shared cache cho Facebook profile pictures
 * 
 * DEVELOPMENT: In-memory cache (Map)
 * PRODUCTION: Nên migrate sang Redis
 * 
 * Migration guide:
 * 1. Install: npm install ioredis
 * 2. Setup Redis connection
 * 3. Replace Map methods với Redis commands:
 *    - get() → redis.get()
 *    - set() → redis.set() với TTL
 *    - delete() → redis.del()
 *    - clear() → redis.flushdb()
 */

interface CacheEntry {
  url: string
  timestamp: number
}

class ProfilePictureCache {
  private cache: Map<string, CacheEntry>
  private readonly CACHE_DURATION = 1000 * 60 * 60 * 24 // 24 hours
  private readonly MAX_ENTRIES = 1000

  constructor() {
    this.cache = new Map()
  }

  /**
   * Get profile picture URL from cache
   */
  get(psid: string): string | null {
    const cacheKey = `profile:${psid}`
    const cached = this.cache.get(cacheKey)

    if (!cached) {
      return null
    }

    // Check if expired
    if (Date.now() - cached.timestamp > this.CACHE_DURATION) {
      this.cache.delete(cacheKey)
      return null
    }

    return cached.url
  }

  /**
   * Set profile picture URL to cache
   */
  set(psid: string, url: string): void {
    const cacheKey = `profile:${psid}`
    
    this.cache.set(cacheKey, {
      url,
      timestamp: Date.now(),
    })

    // Auto cleanup when cache is too large
    this.cleanup()
  }

  /**
   * Delete specific cache entry
   */
  delete(psid: string): boolean {
    const cacheKey = `profile:${psid}`
    return this.cache.delete(cacheKey)
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  getStats(): {
    size: number
    maxSize: number
    cacheDuration: number
  } {
    return {
      size: this.cache.size,
      maxSize: this.MAX_ENTRIES,
      cacheDuration: this.CACHE_DURATION,
    }
  }

  /**
   * Cleanup old entries when cache is too large
   */
  private cleanup(): void {
    if (this.cache.size <= this.MAX_ENTRIES) {
      return
    }

    // Sort by timestamp and keep only newest entries
    const sortedEntries = Array.from(this.cache.entries()).sort(
      (a, b) => b[1].timestamp - a[1].timestamp
    )

    this.cache.clear()
    
    sortedEntries.slice(0, this.MAX_ENTRIES).forEach(([key, value]) => {
      this.cache.set(key, value)
    })
  }
}

// Singleton instance
export const profilePictureCache = new ProfilePictureCache()

