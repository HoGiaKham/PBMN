// app/api/env/route.ts
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export const runtime = 'nodejs';

export async function GET() {
	return NextResponse.json(
		{
			BASE_URL: process.env.BASE_URL ?? null,
			API_BASE_URL: process.env.API_BASE_URL ?? null,
		},
		{ headers: { 'Cache-Control': 'no-store' } }
	);
}
