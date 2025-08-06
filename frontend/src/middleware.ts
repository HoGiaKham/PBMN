import { jwtVerify } from 'jose'
import { JOSEError } from 'jose/errors'
import { NextRequest, NextResponse } from 'next/server'

const secret = new TextEncoder().encode(process.env.NEXT_PUBLIC_JWT_SECRET)

// Các route công khai không cần xác thực
const publicPaths = [
	'/login',
	'/favicon.ico',
	'/api/public',
	'/static',
	'/assets',
]

function isPublic(pathname: string) {
	return publicPaths.some(path => pathname.startsWith(path))
}

export async function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl
	const token = request.cookies.get('auth_token')?.value

	// ✅ Nếu route công khai, cho phép truy cập
	if (isPublic(pathname)) {
		// Nếu đang ở /login nhưng đã có token hợp lệ → redirect về /home
		if (pathname.startsWith('/login') && token) {
			try {
				await jwtVerify(token, secret)
				return NextResponse.redirect(new URL('/home', request.url))
			} catch {
				return NextResponse.next()
			}
		}

		return NextResponse.next()
	}

	// 🔐 Với các route cần bảo vệ
	if (!token) {
		return NextResponse.redirect(new URL('/login', request.url))
	}

	try {
		await jwtVerify(token, secret)
		return NextResponse.next()
	} catch (err) {
		const joseErr = err as JOSEError
		console.warn('JWT verification failed:', joseErr.message)
		return NextResponse.redirect(new URL('/login', request.url))
	}
}

export const config = {
	matcher: [
		// Bắt tất cả route trừ các route bắt đầu bằng:
		// _next/, static/, images/, favicon.ico, api/public
		'/((?!_next/static|_next/image|favicon.ico|static|images|api/public).*)',
	],
}
