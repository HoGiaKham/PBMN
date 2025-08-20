// /app/api/auth/facebook/callback/route.ts
import { getRuntimeConfig, httpRequest } from '@/lib/server'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')

    if (!code) {
      return new Response('Missing code', { status: 400 })
    }

    const cookieHeader = request.headers.get('cookie') || ''

    const response = await httpRequest('/facebook/connect-account', {
      method: 'POST',
      body: { code },
      headers: {
        cookie: cookieHeader,
      },
    })

    console.log('Handle Callback Facebook Login Sucess: ', response)
  } catch (err) {
    console.log('Handle Callback Facebook Login Fail: ', err)
  }

  const { BASE_URL } = getRuntimeConfig()
  return NextResponse.redirect(new URL(`${BASE_URL}/accounts`).toString())
}
