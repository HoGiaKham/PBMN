"use client"

import React, { useEffect, useRef, useState } from "react"
import clsx from "clsx"
import { usePresignedUpload } from "@/hooks/usePresignedUpload"
import Image from "next/image"
import IconButton from "../../button/IconButton"
import { LuCloudUpload as CloudUpload, LuTrash2 as Trash2 } from "react-icons/lu"
import { uploadImages } from "@/features/marketing/facebook-asset/services/facebook-image.service"
import { uploadVideos } from "@/features/marketing/facebook-asset/services/facebook-video.service"
import { useUploadFileModal } from "./UploadFileModal.context"

type LocalFile = {
  file: File
  previewUrl: string
  progress: number
  message: string
  uploadedUrl?: string
  mimeType?: string
}

type Props = {
  accountId: number
  adChannelId: number
  providerAdChannelId: string
  onUploaded?: () => void
  onError?: (err: Error) => void
  accept?: string
  disabled?: boolean
  className?: string
}

export default function FacebookFileUploader({
  accountId,
  adChannelId,
  providerAdChannelId,
  onUploaded,
  onError,
  accept = "image/*,video/*",
  disabled = false,
  className = "",
}: Props) {
  const { setDisableClose, setDisableConfirm } = useUploadFileModal()

  const [files, setFiles] = useState<LocalFile[]>([])
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const { uploadFile } = usePresignedUpload()

  const pickFile = () => inputRef.current?.click()

  // 🔹 Theo dõi files để disable/enable
  useEffect(() => {
    if (files.length > 0) {
      setDisableClose(true)
      setDisableConfirm(true)
    } else {
      setDisableClose(false)
      setDisableConfirm(false)
    }
  }, [files.length, setDisableClose, setDisableConfirm])

  useEffect(() => {
    return () => files.forEach((f) => URL.revokeObjectURL(f.previewUrl))
  }, [files])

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
    if (files.length === 0) return
    try {
      setUploading(true)

      await Promise.allSettled(
        files.map(async (f, index) => {
          try {
            // B1: Upload MinIO
            const result = await uploadFile(f.file, {
              destination: "FB_ADS",
              onProgress: (p) => updateFile(index, { progress: p }),
            })

            updateFile(index, {
              uploadedUrl: result.url,
              mimeType: result.type,
              message: "Đã upload nội bộ",
              progress: 100,
            })

            // B2: Upload sang Facebook
            const isVideo = result.type?.startsWith("video/")
            const isImage = result.type?.startsWith("image/")

            updateFile(index, {
              message: `Đang upload ${isVideo ? "Video" : "Ảnh"} lên Facebook...`,
            })

            if (isVideo) {
              await uploadVideos({
                accountId,
                adChannelId,
                providerAdChannelId,
                url: result.url,
                kind: "video",
              })
            } else if (isImage) {
              await uploadImages({
                accountId,
                adChannelId,
                providerAdChannelId,
                url: result.url,
                kind: "image",
              })
            } else {
              throw new Error("File không phải ảnh hoặc video hợp lệ")
            }

            updateFile(index, { message: "Upload Facebook thành công" })
          } catch (err: any) {
            updateFile(index, { message: `Lỗi: ${err.message}` })
            throw err
          }
        }),
      )

      // 🔹 Sau khi upload hết thì clear file => enable lại
      setFiles([])
    } catch (err: any) {
      onError?.(err instanceof Error ? err : new Error("Upload thất bại"))
    } finally {
      onUploaded?.()
      setUploading(false)
    }
  }

  return (
    <div className={clsx("rounded-df border border-line bg-white", className)}>
      <div className="flex items-center justify-between gap-4 px-4 pt-4">
        <div>
          <h4 className="text-sm font-semibold text-slate-800">Upload file Facebook</h4>
          <p className="text-xs text-slate-500 mt-0.5">Ảnh hoặc video. Kéo thả hoặc chọn từ máy.</p>
        </div>
        <div className="flex items-center gap-2">
          <IconButton
            type="button"
            variant="danger"
            size="sm"
            onClick={() => setFiles([])}
            disabled={uploading || files.length === 0}
            className="!leading-normal"
          >
            <Trash2 size={15} />
            Xóa tất cả
          </IconButton>
          <IconButton
            type="button"
            variant="primary"
            size="sm"
            onClick={handleUploadAll}
            disabled={uploading || disabled || files.length === 0}
            className="!leading-normal"
          >
            <CloudUpload size={15} />
            {uploading ? "Đang upload..." : "Upload tất cả"}
          </IconButton>
        </div>
      </div>

      {/* Dropzone */}
      <div
        onClick={pickFile}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          if (e.dataTransfer.files) addFiles(Array.from(e.dataTransfer.files))
        }}
        className={clsx(
          "mx-4 my-3 rounded-df border-2 border-dashed transition",
          "bg-slate-50/60 hover:bg-slate-50",
          "border-slate-300",
          disabled ? "opacity-60 pointer-events-none" : "cursor-pointer",
        )}
      >
        <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
          <div className="text-slate-500 text-sm">
            <span className="font-medium">Kéo & thả</span> hoặc
            <button type="button" className="ml-1 text-primary underline">
              chọn file
            </button>
          </div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={accept}
            className="hidden"
            disabled={disabled}
            onChange={(e) => {
              if (e.target.files) addFiles(Array.from(e.target.files))
            }}
          />
        </div>
      </div>

      {/* File list */}
      <div className="grid grid-cols-2 px-4 gap-3 my-4">
        {files.map((f, i) => (
          <div key={i} className="flex gap-3">
            <div className="relative w-14 aspect-square rounded overflow-hidden border border-line bg-slate-100">
              {f.file.type.startsWith("image/") ? (
                <Image
                  src={f.previewUrl}
                  alt={f.file.name}
                  fill
                  unoptimized
                  className="object-cover"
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
            <div className="flex-1 flex flex-col items-start gap-[6px]">
              <div className="truncate text-[0.8rem] font-semibold text-slate-900 leading-none">
                {f.file.name}
              </div>
              <div className="text-xs text-slate-600 leading-none flex gap-4 mt-0.5">
                <span>
                  {(f.file.size / 1024 / 1024).toFixed(2)} MB • {f.file.type}
                </span>
                {f.message && <span className="truncate">{f.message}</span>}
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => clearFile(i)}
                className="text-xs text-danger"
              >
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
