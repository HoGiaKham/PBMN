"use client"

import { useState, useCallback } from "react"
import { prepareUpload, finalizeUploadFile } from "@/lib/server/uploadFile"

export function usePresignedUpload() {
  const [progressMap, setProgressMap] = useState<Record<string, number>>({})

  /**
   * Step 1: Presign + upload MinIO (chưa finalize)
   */
  const uploadFile = useCallback(
    async (
      file: File,
      opts?: {
        destination?: string
        signal?: AbortSignal
        onProgress?: (percent: number) => void
      },
    ) => {
      const res = await prepareUpload(file, {
        destination: opts?.destination,
        signal: opts?.signal,
        onProgress: (p) => {
          setProgressMap((prev) => ({ ...prev, [file.name]: p }))
          opts?.onProgress?.(p)
        },
      })

      // clear progress khi xong upload MinIO
      setProgressMap((prev) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [file.name]: _, ...rest } = prev
        return rest
      })

      return res // { sessionId, key, size, file }
    },
    [],
  )

  /**
   * Step 2: Finalize khi user bấm Save
   */
  const saveFile = useCallback(async (sessionId: string, size: number) => {
    return finalizeUploadFile(sessionId, size)
  }, [])

  return { uploadFile, saveFile, progressMap }
}
