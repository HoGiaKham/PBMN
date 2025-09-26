export const dynamic = "force-dynamic"
export const revalidate = 0

export async function GET() {
  const cfg = {
    BASE_URL: process.env.BASE_URL ?? null,
    API_BASE_URL: process.env.API_BASE_URL ?? null,
    MINIO_PUBLIC_URL: process.env.MINIO_PUBLIC_URL ?? null,
  }
  return Response.json(cfg, { headers: { "Cache-Control": "no-store" } })
}
