import { NextResponse } from "next/server"
import { FACEBOOK_OAUTH_DIALOG_URL } from "@/lib/constants/facebook"

export async function GET() {
  const clientId = process.env.FACEBOOK_CLIENT_ID!
  const redirectUri = process.env.FACEBOOK_REDIRECT_URI!
  const scope = process.env.FACEBOOK_SCOPE!

  const url = new URL(FACEBOOK_OAUTH_DIALOG_URL)
  url.searchParams.set("client_id", clientId)
  url.searchParams.set("redirect_uri", redirectUri)
  url.searchParams.set("scope", scope)
  url.searchParams.set("response_type", "code")

  return NextResponse.redirect(url.toString())
}
