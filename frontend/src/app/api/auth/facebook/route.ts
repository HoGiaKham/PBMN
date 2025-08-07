// /app/auth/facebook/route.ts
import { NextResponse } from 'next/server'

export async function GET() {
	const clientId = process.env.FACEBOOK_CLIENT_ID!
	const redirectUri = process.env.FACEBOOK_REDIRECT_URI!

	const url = new URL('https://www.facebook.com/v23.0/dialog/oauth')
	url.searchParams.set('client_id', clientId)
	url.searchParams.set('redirect_uri', redirectUri)
	url.searchParams.set('scope', 'email,pages_show_list,public_profile,pages_messaging,ads_read,ads_management,business_management')
	url.searchParams.set('response_type', 'code')

	return NextResponse.redirect(url.toString())
}
