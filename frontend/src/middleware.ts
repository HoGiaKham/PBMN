import { jwtVerify } from 'jose'
import { JOSEError } from 'jose/errors'
import { NextRequest, NextResponse } from 'next/server'

const secret = new TextEncoder().encode(process.env.NEXT_PUBLIC_JWT_SECRET)
// (khuyến nghị) ép thuật toán cho rõ ràng:
// const verifyOpts = { algorithms: ['HS256'] as const }

const publicPaths = ['/login', '/favicon.ico', '/api/public', '/static', '/assets']
const isPublic = (p: string) => publicPaths.some(x => p.startsWith(x))

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = request.cookies.get('auth_token')?.value

  // Route công khai
  if (isPublic(pathname)) {
    // Nếu đang ở /login mà đã có token -> cố verify
    if (pathname.startsWith('/login') && token) {
      try {
        await jwtVerify(token, secret /*, verifyOpts */)
        return NextResponse.redirect(new URL('/home', request.url))
      } catch {
        // Token hỏng -> xóa cookie và cho vào trang login
        const res = NextResponse.next()
        res.cookies.delete('auth_token') // hoặc set expires=0 (xem chú ý phía dưới)
        return res
      }
    }
    return NextResponse.next()
  }

  // Route cần bảo vệ
  if (!token) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  try {
    await jwtVerify(token, secret /*, verifyOpts */)
    return NextResponse.next()
  } catch (err) {
    const joseErr = err as JOSEError
    console.warn('JWT verification failed:', joseErr.message)

    // Xóa cookie rồi redirect về /login
    const res = NextResponse.redirect(new URL('/login', request.url))
    res.cookies.delete('auth_token') // <-- clear cookie
    return res
  }
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|static|images|api/public).*)'],
}
