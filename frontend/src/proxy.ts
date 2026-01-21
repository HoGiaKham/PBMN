import { getPermissionsFromToken } from "@/lib/shared/jwt-utils"
import { getRequiredPermission } from "@/lib/shared/route-permission.config"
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

    // const requiredPerm = getRequiredPermission(pathname)
    // if (requiredPerm) {
    //   let userPermissions = getPermissionsFromToken(token)

    //   if (userPermissions.length === 0) {
    //     const url = new URL("/api/auth/permissions", request.url)
    //     const resp = await fetch(url, {
    //       headers: { Cookie: request.headers.get("cookie") ?? "" },
    //       cache: "no-store",
    //     })
    //     if (resp.ok) {
    //       const data = await resp.json()
    //       userPermissions = Array.isArray(data.permissions) ? data.permissions : []
    //     }
    //   }

    //   if (!userPermissions.includes(requiredPerm)) {
    //     console.warn(`Permission denied: ${requiredPerm}`)
    //     return NextResponse.redirect(new URL("/home", request.url))
    //   }
    // }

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
