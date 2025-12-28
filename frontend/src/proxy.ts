import { getPermissionsFromToken } from "@/lib/shared/jwt-utils"
import { PERMISSIONS } from "@/lib/shared/permission.constants"
import { jwtVerify } from "jose"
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
  "/images",
]

const isPublic = (p: string) => publicPaths.some((x) => p.startsWith(x))

const routePermissionMap: Record<string, string> = {
  "/home": PERMISSIONS.MAIN_DASHBOARD,
  "/notification": PERMISSIONS.MAIN_NOTIFICATION,
  "/report/ad-spend": PERMISSIONS.MAIN_REPORT_AD_SPEND,
  "/report/order": PERMISSIONS.MAIN_REPORT_ORDER,
  "/report/telesales-task/dashboard": PERMISSIONS.MAIN_REPORT_TELESALES_TASK,
  "/report/telesales-task/sale": PERMISSIONS.MAIN_REPORT_TELESALES_TASK_SALE,
  "/report/telesales-task/marketing": PERMISSIONS.MAIN_REPORT_TELESALES_TASK_MARKETING,
  "/report/user-chat-statistic": PERMISSIONS.MAIN_REPORT_USER_CHAT_STATISTIC,
  "/system": PERMISSIONS.ADMIN_SYSTEM,
  "/roles": PERMISSIONS.MAIN_SYSTEM_ROLE,
  "/users": PERMISSIONS.MAIN_SYSTEM_USER,
  "/user-groups": PERMISSIONS.MAIN_SYSTEM_USER_GROUP,
  "/automation": PERMISSIONS.MAIN_AUTOMATION,
  "/table-config": PERMISSIONS.MAIN_MARKETING_ADS_METRIC,
  "/page-welcome-message": PERMISSIONS.MAIN_MARKETING_PAGE_WELCOME_MESSAGE,
  "/template-campaign": PERMISSIONS.MAIN_MARKETING_TEMPLATE_CAMPAIGN,
  "/my-collection": PERMISSIONS.MAIN_MEDIA,
  "/accounts": PERMISSIONS.MAIN_ACCOUNT,
  "/ad-channels": PERMISSIONS.MAIN_MARKETING_AD_CHANNELS,
  "/ads-creator": PERMISSIONS.MAIN_MARKETING_ADS_CREATOR,
  "/telesale": PERMISSIONS.MAIN_TELESALE_TASK,
  "/telesale-marketing": PERMISSIONS.MAIN_TELESALE_TASK_MARKETING,
  "/telesale-workflow": PERMISSIONS.MAIN_TELESALE_WORKFLOW,
  "/lead-flow-users": PERMISSIONS.MAIN_TELESALE_USER,
  "/product-categories": PERMISSIONS.MAIN_PRODUCT_CATEGORY,
  "/products": PERMISSIONS.MAIN_PRODUCT_LIST,
  "/orders": PERMISSIONS.MAIN_ORDER_LIST,
  "/customers": PERMISSIONS.MAIN_CUSTOMER_LIST,
  "/channels": PERMISSIONS.MAIN_MESSAGING_CHANNELS,
  "/chat": PERMISSIONS.MAIN_MESSAGING_CHAT,
  "/multi-chat": PERMISSIONS.MAIN_MESSAGING_MULTI_CHAT,
  "/ad-action-logs": PERMISSIONS.ADMIN_LOG_AD_ACTION,
  "/ads-creator-batch": PERMISSIONS.ADMIN_LOG_ADS_CREATOR_BATCH,
  "/workflow-logs": PERMISSIONS.ADMIN_LOG_WORKFLOW,
  "/report/orders": PERMISSIONS.MAIN_ORDER_REPORT,
  "/blacklist": PERMISSIONS.MAIN_BLACKLIST,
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
