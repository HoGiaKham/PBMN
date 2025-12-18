import { NextRequest, NextResponse } from "next/server"
import { jwtVerify, decodeJwt } from "jose"
import { JOSEError } from "jose/errors"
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
  "/blacklist": "main.media",
}

function getRequiredPermission(pathname: string): string | null {
  if (routePermissionMap[pathname]) return routePermissionMap[pathname]
  for (const [route, perm] of Object.entries(routePermissionMap)) {
    if (pathname.startsWith(route)) return perm
  }
  return null
}

// function extractUsername(token?: string): string | null {
//   if (!token) return null
//   try {
//     const decoded = decodeJwt(token)
//     return (decoded.username as string) || (decoded.sub as string) || null
//   } catch {
//     return null
//   }
// }

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname
  const token = request.cookies.get("auth_token")?.value

  // const username = extractUsername(token)
  // console.log(`[Proxy] ${pathname} - ${username ?? "null"}`)

  /** PUBLIC ROUTES */
  if (isPublic(pathname)) {
    if (pathname.startsWith("/login") && token) {
      try {
        await jwtVerify(token, secret)
        return NextResponse.redirect(new URL("/home", request.url))
      } catch {
        return NextResponse.rewrite(new URL(pathname, request.url))
      }
    }
    return NextResponse.next()
  }

  /** PROTECTED ROUTE (no token) */
  if (!token) return NextResponse.redirect(new URL("/login", request.url))

  try {
    await jwtVerify(token, secret)

    const requiredPerm = getRequiredPermission(pathname)
    if (requiredPerm) {
      let userPermissions = getPermissionsFromToken(token)

      if (userPermissions.length === 0) {
        const url = new URL("/api/auth/permissions", request.url)
        const resp = await fetch(url, {
          headers: { Cookie: request.headers.get("cookie") ?? "" },
          cache: "no-store",
        })
        if (resp.ok) {
          const data = await resp.json()
          userPermissions = Array.isArray(data.permissions) ? data.permissions : []
        }
      }

      if (!userPermissions.includes(requiredPerm)) {
        console.warn(`Permission denied: ${requiredPerm}`)
        return NextResponse.redirect(new URL("/home", request.url))
      }
    }

    return NextResponse.next()
  } catch (err) {
    const e = err as JOSEError
    console.warn("JWT failed:", e.message)
    return NextResponse.redirect(new URL("/login", request.url))
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|static|images|api/public).*)"],
}
