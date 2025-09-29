"use client"

import { useAdChannels } from "@/app/(private)/ad-channels/provider.ad-channels"
import { uploadImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { uploadVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import clsx from "clsx"
import React, { useEffect, useRef, useState } from "react"
import { usePresignedUpload } from "@/hooks/usePresignedUpload"

const LOCAL_TEST_ASSET_URL = null
const LOCAL_TEST_IMAGE_URL = null

type LocalFile = {
  file: File
  previewUrl: string
  progress: number
  message: string
  uploadedUrl?: string
  mimeType?: string
}

type LocalFileUploaderProps = {
  onUploaded?: () => void
  onError?: (err: Error) => void
  accept?: string
  disabled?: boolean
  className?: string
}

export default function LocalFileUploader({
  onUploaded,
  onError,
  accept = "image/*,video/*",
  disabled = false,
  className = "",
}: LocalFileUploaderProps) {
  const [files, setFiles] = useState<LocalFile[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const {
    selectedAccountId: accountId,
    selectedProviderChannelId: providerAdChannelId,
    selectedChannelId: adChannelId,
  } = useAdChannels()

  const { uploadFile } = usePresignedUpload()

  const pickFile = () => inputRef.current?.click()

  useEffect(() => {
    return () => {
      files.forEach((f) => URL.revokeObjectURL(f.previewUrl))
    }
  }, [files])

  const handleDrop: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.dataTransfer.files) return
    addFiles(Array.from(e.dataTransfer.files))
  }

  const handleDragOver: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
  }

  const addFiles = (newFiles: File[]) => {
    const mapped: LocalFile[] = newFiles.map((f) => ({
      file: f,
      previewUrl: URL.createObjectURL(f),
      progress: 0,
      message: "",
    }))
    setFiles((prev) => [...prev, ...mapped])
  }

  const clearFile = (index: number) => {
    setFiles((prev) => {
      const copy = [...prev]
      URL.revokeObjectURL(copy[index].previewUrl)
      copy.splice(index, 1)
      return copy
    })
  }

  const updateFile = (index: number, patch: Partial<LocalFile>) => {
    setFiles((prev) => {
      const copy = [...prev]
      copy[index] = { ...copy[index], ...patch }
      return copy
    })
  }

  const handleUploadAll = async () => {
    if (files.length === 0 || !adChannelId) return
    try {
      setUploading(true)

      // 1) Upload tất cả file nội bộ (presigned)
      const uploadedResults = await Promise.allSettled(
        files.map(async (f, index) => {
          try {
            const result = await uploadFile(f.file, {
              destination: "FB_ADS",
              onProgress: (p) => updateFile(index, { progress: p }),
            })

            const enrichedFile = {
              ...f,
              uploadedUrl: result.url,
              mimeType: result.type,
            }

            updateFile(index, {
              ...enrichedFile,
              message: "Đã upload xong nội bộ",
              progress: 100,
            })

            return enrichedFile
          } catch (err: any) {
            updateFile(index, { message: `Upload nội bộ lỗi: ${err.message}` })
            throw err
          }
        }),
      )

      // 2) Sau khi tất cả file nội bộ đã xong, mới đẩy lên Facebook
      await Promise.allSettled(
        uploadedResults.map(async (res: any, i) => {
          if (res.status !== "fulfilled") return

          const f = res.value // file có uploadedUrl, mimeType
          try {
            if (!f.uploadedUrl) throw new Error("Thiếu URL từ upload nội bộ")
            if (!accountId || !providerAdChannelId)
              throw new Error("Thiếu accountId/providerAdChannelId để upload Facebook")

            const isVideo = f.mimeType?.startsWith("video/")
            const isImage = f.mimeType?.startsWith("image/")

            updateFile(i, {
              message: `Đang upload ${isVideo ? "Video" : "Ảnh"} lên Facebook...`,
            })

            if (isVideo) {
              await uploadVideos({
                accountId,
                adChannelId,
                providerAdChannelId,
                url: LOCAL_TEST_ASSET_URL || f.uploadedUrl,
                kind: "video",
              })
            } else if (isImage) {
              await uploadImages({
                accountId,
                adChannelId,
                providerAdChannelId,
                url: LOCAL_TEST_IMAGE_URL || f.uploadedUrl,
                kind: "image",
              })
            } else {
              throw new Error("File không phải ảnh hoặc video")
            }

            updateFile(i, { message: "Upload Facebook thành công" })
          } catch (err: any) {
            updateFile(i, { message: `${err.message || "Upload Facebook lỗi"}` })
          }
        }),
      )
    } catch (err: any) {
      onError?.(err instanceof Error ? err : new Error("Upload thất bại"))
    } finally {
      onUploaded?.()
      setUploading(false)
    }
  }

  return (
    <div className={clsx("rounded-df border border-line bg-white", className)}>
      {/* Header */}
      <div className="px-4 pt-4">
        <h4 className="text-sm font-semibold text-slate-800">Tải nhiều file</h4>
        <p className="text-xs text-slate-500 mt-0.5">Ảnh hoặc video. Kéo thả hoặc chọn từ máy.</p>
      </div>

      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className={clsx(
          "mx-4 my-3 rounded-df border-2 border-dashed transition",
          "bg-slate-50/60 hover:bg-slate-50",
          "border-slate-300",
          disabled ? "opacity-60 pointer-events-none" : "cursor-pointer",
        )}
        onClick={pickFile}
      >
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
          <div className="text-slate-500 text-sm">
            <span className="font-medium">Kéo & thả</span> hoặc
            <button type="button" className="ml-1 text-primary underline" onClick={pickFile}>
              chọn file
            </button>
          </div>
          <div className="text-[11px] text-slate-400">Hỗ trợ: {accept}</div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={accept}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(Array.from(e.target.files))
            }}
            disabled={disabled}
          />
        </div>
      </div>

      {/* File list */}
      {files.map((f, index) => (
        <div key={index} className="px-4 mt-3">
          <div className="flex items-center gap-3">
            <div className="relative w-20 aspect-square rounded-df overflow-hidden border bg-slate-100">
              {f.file.type.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={f.previewUrl}
                  alt={f.file.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : f.file.type.startsWith("video/") ? (
                <video
                  src={f.previewUrl}
                  className="absolute inset-0 w-full h-full object-cover"
                  muted
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-xs text-slate-500">
                  FILE
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 mb-4">
              <div className="truncate text-sm font-medium text-slate-800">{f.file.name}</div>
              <div className="text-xs text-slate-500">
                {(f.file.size / 1024 / 1024).toFixed(2)} MB • {f.file.type || "unknown"}
              </div>

              {/* Progress */}
              {f.progress > 0 && f.progress < 100 && (
                <div className="mt-2">
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-600 transition-[width]"
                      style={{ width: `${f.progress}%` }}
                    />
                  </div>
                  <div className="mt-1 text-right text-xs text-slate-500">
                    {Math.round(f.progress)}%
                  </div>
                </div>
              )}

              {f.message && <div className="mt-2 text-xs text-slate-600">{f.message}</div>}
            </div>

            <button
              type="button"
              onClick={() => clearFile(index)}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              Xóa
            </button>
          </div>
        </div>
      ))}

      {/* Upload all */}
      {files.length > 0 && (
        <div className="px-4 pb-4 mt-3">
          <button
            type="button"
            onClick={handleUploadAll}
            disabled={uploading || disabled}
            className={clsx(
              "inline-flex items-center gap-2 rounded-df px-4 py-2 text-sm text-white",
              "bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            {uploading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
            )}
            Upload tất cả
          </button>
        </div>
      )}
    </div>
  )
}
