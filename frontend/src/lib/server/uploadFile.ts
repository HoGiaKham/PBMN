"use client"

import { getRuntimeConfig } from "@/lib/server/getRuntimeConfig"
import { handleLogout } from "@/features/auth/services/auth-service"

export type PresignResponse = {
  sessionId: string
  uploadUrl: string
  url: string
  key: string
  expiresIn: number
}

export type UploadedFile = {
  id: number
  url: string
  filename: string
  originalName: string
  mimeType: string
  size: number
  createdAt: string
  relativePath?: string
}

function join(base: string | null, path: string) {
  if (!base) throw new Error("API_BASE_URL is not configured")
  return `${base.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`
}

async function jsonFetch<T>(input: RequestInfo, init: RequestInit = {}): Promise<T> {
  const res = await fetch(input, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  })
  if (res.status === 401) {
    await handleLogout("/login")
    throw new Error("Phiên đăng nhập đã hết hạn.")
  }
  if (!res.ok) {
    let msg = "Request failed"
    try {
      const data = await res.json()
      msg = data?.message || msg
    } catch { }
    throw new Error(msg)
  }
  return res.json()
}

/** 1) Gọi NestJS xin presigned URL */
export async function presignUpload(params: {
  originalName: string
  mimeType: string
  destination?: string
}): Promise<PresignResponse> {
  const { API_BASE_URL } = getRuntimeConfig<{ API_BASE_URL: string | null }>()
  const url = join(API_BASE_URL, "/upload/presign")
  return jsonFetch<PresignResponse>(url, {
    method: "POST",
    body: JSON.stringify(params),
  })
}

/** 2) PUT trực tiếp file lên MinIO */
export function putToPresignedUrl(opts: {
  presignedUrl: string
  file: File
  onProgress?: (percent: number) => void
  signal?: AbortSignal
}): Promise<void> {
  const { presignedUrl, file, onProgress, signal } = opts
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open("PUT", presignedUrl, true)
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream")

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded * 100) / e.total))
      }
    }
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed with status ${xhr.status}`))
    xhr.onerror = () => reject(new Error("Network error"))

    if (signal) {
      const onAbort = () => {
        try {
          xhr.abort()
        } catch { }
        reject(new Error("Upload aborted"))
      }
      if (signal.aborted) return onAbort()
      signal.addEventListener("abort", onAbort, { once: true })
    }

    xhr.send(file)
  })
}

/** 3) Finalize (lưu DB) */
export async function finalizeUpload(params: {
  sessionId: string
  size: number
}): Promise<UploadedFile> {
  const { API_BASE_URL } = getRuntimeConfig<{ API_BASE_URL: string | null }>()
  const url = join(API_BASE_URL, "/upload/complete")
  return jsonFetch<UploadedFile>(url, {
    method: "POST",
    body: JSON.stringify(params),
  })
}

/** ========== Flow mới theo yêu cầu ========== */

/**
 * Step 1: User chọn file → presign + upload MinIO
 * Chưa lưu DB, chỉ trả về sessionId + key
 */
export async function prepareUpload(
  file: File,
  opts?: { onProgress?: (percent: number) => void; signal?: AbortSignal; destination?: string },
): Promise<{ sessionId: string; key: string; size: number; url: string, type: string }> {
  const pre = await presignUpload({
    originalName: file.name,
    mimeType: file.type,
    destination: opts?.destination,
  })

  await putToPresignedUrl({
    presignedUrl: pre.uploadUrl,
    file,
    onProgress: opts?.onProgress,
    signal: opts?.signal,
  })

  return { sessionId: pre.sessionId, key: pre.key, size: file.size, type: file.type, url: pre.url }
}

/**
 * Step 2: Khi user nhấn Save → finalize (lưu DB)
 */
export async function finalizeUploadFile(sessionId: string, size: number) {
  return finalizeUpload({ sessionId, size })
}
