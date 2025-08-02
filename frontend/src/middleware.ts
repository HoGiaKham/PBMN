import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const publicPaths = ['/login']

export function middleware(request: NextRequest) {
	// console.log('Middleware triggered for:', request.nextUrl.pathname);
	// const { pathname } = request.nextUrl
	// const token = request.cookies.get('token')?.value

	// const isPublic = publicPaths.some((path) => pathname.startsWith(path))

	// if (isPublic && token) {
	// 	// Nếu đã login mà vào trang login → redirect về home
	// 	return NextResponse.redirect(new URL('/home', request.url))
	// }

	// if (!isPublic && !token) {
	// 	// Nếu chưa login mà vào trang private → redirect về login
	// 	return NextResponse.redirect(new URL('/login', request.url))
	// }

	// Cho phép request tiếp tục
	return NextResponse.next()
}

export const config = {
	matcher: [
		// Apply middleware cho tất cả route trừ static và API
		'/((?!api|_next/static|_next/image|favicon.ico).*)',
	],
}