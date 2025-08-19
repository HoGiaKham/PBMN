// /app/api/auth/facebook/callback/route.ts
import { httpRequest } from '@/lib/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
	try {
		const { searchParams } = new URL(request.url)
		const code = searchParams.get('code')
		console.log(request.url);

		if (!code) {
			return new Response('Missing code', { status: 400 })
		}

		const cookieHeader = request.headers.get('cookie') || '';

		const response = await httpRequest('/facebook/connect-account', {
			method: 'POST',
			body: { code },
			headers: {
				'cookie': cookieHeader
			}
		});

		console.log(request.url);
		

		console.log('Handle Callback Facebook Login: ', response);

	} catch (err) {
		console.log('Handle Callback Facebook Login: ', err);
	}

	return NextResponse.redirect(new URL('/accounts', request.url).toString().replace('#_=_', ''))
}
