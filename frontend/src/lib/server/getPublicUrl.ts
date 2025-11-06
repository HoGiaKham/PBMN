import { getRuntimeConfig } from "./getRuntimeConfig"

export function getPublicUrl(bucket: string, relativePath: string): string | undefined {
  const { MINIO_PUBLIC_URL } = getRuntimeConfig()
  if (!MINIO_PUBLIC_URL || !bucket || !relativePath) return undefined
  return `${MINIO_PUBLIC_URL}/${bucket}/${relativePath}`
}

export function getRelativePath(bucket: string, relativePath: string): string | undefined {
  if (!bucket || !relativePath) return undefined
  return `${bucket}/${relativePath}`
}
