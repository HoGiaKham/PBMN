import { jwtVerify, decodeJwt } from "jose"
import { JOSEError } from "jose/errors"
import { NextRequest, NextResponse } from "next/server"
import { getPermissionsFromToken } from "@/lib/shared/jwt-utils"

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
  "/images",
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
  "/channels": "main.messaging.channels",
  "/chat": "main.messaging.chat",
  "/multi-chat": "main.messaging.multi-chat",
  "/ad-action-logs": "admin.log.ad-action",
  "/ads-creator-batch": "admin.log.ads-creator-batch",
  "/workflow-logs": "admin.log.workflow",
  "/report/orders": "main.order.report",
  "/report/user-chat-statistic": "main.report.user-chat-statistic",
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
 * Fetch permissions from internal API route
 * This is a fallback when permissions are not in JWT token
 * API route will call backend /auth/me to get permissions
 */
async function fetchPermissionsFromAPI(request: NextRequest): Promise<string[]> {
  try {
    const url = new URL("/api/auth/permissions", request.url)
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Cookie: request.headers.get("cookie") || "",
      },
      // Cache for 5 minutes to reduce DB calls
      next: { revalidate: 300 },
    })

    if (!response.ok) return []

    const data = await response.json()
    return Array.isArray(data.permissions) ? data.permissions : []
  } catch {
    return []
  }
}

/**
 * Trích xuất username từ JWT token
 * Trả về username hoặc null nếu không có token hoặc decode thất bại
 */
function extractUsername(token: string | undefined): string | null {
  if (!token) {
    return null
  }
  try {
    const decoded = decodeJwt(token)
    return (decoded.username as string) || (decoded.sub as string) || null
  } catch (error) {
    return null
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get("auth_token")?.value

  // Trích xuất username từ token và log theo format: path - username
  const username = extractUsername(token)
  const timestamp = new Date().toISOString()
  console.log(`[Proxy] ${timestamp} - ${pathname} - ${username ?? "null"}`)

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
      // Try to get permissions from JWT token first (fastest)
      let userPermissions = getPermissionsFromToken(token)

      // If no permissions in token, fetch from API (fallback)
      // This handles cases where token was issued before permissions were added to payload
      if (userPermissions.length === 0) {
        console.log(`No permissions in token, fetching from API for route "${pathname}"`)
        userPermissions = await fetchPermissionsFromAPI(request)
      }

      // If still no permissions after fetching, deny access for security
      // Don't allow access and rely on backend - this is a security risk
      if (userPermissions.length === 0) {
        console.warn(`No permissions found for route "${pathname}", denying access`)
        return NextResponse.redirect(new URL("/home", request.url))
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

