import { jwtVerify, decodeJwt } from "jose"
import { JOSEError } from "jose/errors"
import { NextRequest, NextResponse } from "next/server"

const secret = new TextEncoder().encode(process.env.JWT_SECRET)

const publicPaths = [
  "/login",
  "/privacy-policy",
  "/data-deletion",
  "/terms-of-service",
  "/favicon",
  "/api/env",
  "/static",
  "/assets",
]
const isPublic = (p: string) => publicPaths.some((x) => p.startsWith(x))

// Map routes to required permissions (from AppSidebarMenu menuItems)
const routePermissionMap: Record<string, string> = {
  "/home": "main.dashboard",
  "/notification": "main.notification",
  "/report/ad-spend": "main.report.ad-spend",
  "/system": "admin.system",
  "/roles": "main.system.role",
  "/users": "main.system.user",
  "/user-groups": "main.system.user-group",
  "/automation": "main.automation",
  "/table-config": "main.marketing.ads-metric",
  "/page-welcome-message": "main.marketing.page-welcome-message",
  "/template-campaign": "main.marketing.template-campaign",
  "/my-collection": "main.media",
  "/accounts": "main.account",
  "/ad-channels": "main.marketing.ad-channels",
  "/ads-creator": "main.marketing.ads-creator",
  "/telesale": "main.telesale.task",
  "/telesale-workflow": "main.telesale.workflow",
  "/lead-flow-users": "main.telesale.user",
  "/product-categories": "main.product.category",
  "/products": "main.product.list",
  "/orders": "main.order.list",
  "/customers": "main.customer.list",
  "/report/orders": "main.order.report",
  "/channels": "main.messaging.channels",
  "/chat": "main.messaging.chat",
  "/multi-chat": "main.messaging.multi-chat",
  "/ad-action-logs": "admin.log.ad-action",
  "/ads-creator-batch": "admin.log.ads-creator-batch",
  "/workflow-logs": "admin.log.workflow",
}

/**
 * Get required permission for a route path
 * Returns null if route doesn't require permission check
 */
function getRequiredPermission(pathname: string): string | null {
  // Check exact match first
  if (routePermissionMap[pathname]) {
    return routePermissionMap[pathname]
  }

  // Check prefix matches (for nested routes like /report/orders)
  for (const [route, permission] of Object.entries(routePermissionMap)) {
    if (pathname.startsWith(route)) {
      return permission
    }
  }

  return null
}

/**
 * Extract permissions from JWT token payload (if available)
 * Fallback: Try to get from cookie cache
 */
function getPermissionsFromToken(token: string): string[] {
  try {
    const decoded = decodeJwt(token)
    // Try different possible fields for permissions
    if (decoded.permissions && Array.isArray(decoded.permissions)) {
      return decoded.permissions as string[]
    }
    if (decoded.permission && Array.isArray(decoded.permission)) {
      return decoded.permission as string[]
    }
    // If roles array with permissions
    if (decoded.roles && Array.isArray(decoded.roles)) {
      const roles = decoded.roles as any[]
      const permissions = roles.flatMap((r: any) => {
        if (r.permissions && Array.isArray(r.permissions)) {
          return r.permissions.map((p: any) => p.action || p)
        }
        return []
      })
      if (permissions.length > 0) return permissions
    }
    return []
  } catch {
    return []
  }
}

/**
 * Get permissions from cookie cache (set by frontend after login)
 */
function getPermissionsFromCookie(request: NextRequest): string[] {
  try {
    const permissionsCookie = request.cookies.get("user_permissions")?.value
    if (!permissionsCookie) return []
    
    const decoded = decodeURIComponent(permissionsCookie)
    const permissions = JSON.parse(decoded)
    return Array.isArray(permissions) ? permissions : []
  } catch {
    return []
  }
}

/**
 * Fetch permissions from internal API route
 * This is a fallback when permissions are not in token or cookie
 */
async function fetchPermissionsFromAPI(request: NextRequest): Promise<string[]> {
  try {
    const url = new URL("/api/auth/permissions", request.url)
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Cookie: request.headers.get("cookie") || "",
      },
    })
    
    if (!response.ok) return []
    
    const data = await response.json()
    return Array.isArray(data.permissions) ? data.permissions : []
  } catch {
    return []
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("auth_token")?.value
  
  // Route công khai
  if (isPublic(pathname)) {
    // Nếu đang ở /login mà đã có token -> cố verify
    if (pathname.startsWith("/login") && token) {
      try {
        await jwtVerify(token, secret /*, verifyOpts */)
        return NextResponse.redirect(new URL("/home", request.url))
      } catch {
        // Token hỏng -> xóa cookie và cho vào trang login
        const res = NextResponse.next()
        res.cookies.delete("auth_token")
        return res
      }
    }
    return NextResponse.next()
  }

  // Route cần bảo vệ
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  try {
    // Verify token
    await jwtVerify(token, secret /*, verifyOpts */)
    
    // Check permission if route requires it
    const requiredPermission = getRequiredPermission(pathname)
    if (requiredPermission) {
      // Try to get permissions from multiple sources (priority order)
      let userPermissions = getPermissionsFromToken(token)
      
      // Fallback 1: Try cookie cache
      if (userPermissions.length === 0) {
        userPermissions = getPermissionsFromCookie(request)
      }
      
      // Fallback 2: Fetch from API (only if still no permissions)
      // Note: This adds latency, so we prefer token or cookie
      if (userPermissions.length === 0) {
        userPermissions = await fetchPermissionsFromAPI(request)
      }
      
      // If still no permissions, allow access (backend will handle permission check)
      if (userPermissions.length === 0) {
        console.log(`No permissions found for route "${pathname}", allowing access (backend will check)`)
        return NextResponse.next()
      }
      
      // Check if user has required permission
      if (!userPermissions.includes(requiredPermission)) {
        console.warn(`Access denied: User missing permission "${requiredPermission}" for route "${pathname}"`)
        // Redirect to home or show access denied page
        return NextResponse.redirect(new URL("/home", request.url))
      }
    }
    
    return NextResponse.next()
  } catch (err) {
    const joseErr = err as JOSEError
    console.warn("JWT verification failed:", joseErr.message)

    // Xóa cookie rồi redirect về /login
    const res = NextResponse.redirect(new URL("/login", request.url))
    res.cookies.delete("auth_token")
    return res
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|static|images|api/public).*)"],
}
