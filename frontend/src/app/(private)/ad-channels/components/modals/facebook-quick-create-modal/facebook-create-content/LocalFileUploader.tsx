'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import uploadFile from '@/lib/server/uploadFile'
import clsx from 'clsx'
import { buildQueryParams } from '@/lib/server'

type LocalFileUploaderProps = {
  uploadUrl?: string
  onUploaded?: (res: any) => void
  onError?: (err: Error) => void
  accept?: string
  disabled?: boolean
  className?: string
  buttonLabel?: string
}

export default function LocalFileUploader({
  uploadUrl = '/upload',
  onUploaded,
  onError,
  accept = 'image/*,video/*',
  disabled = false,
  className = '',
}: LocalFileUploaderProps) {
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState('')
  const [uploading, setUploading] = useState(false)

  // preview
  useEffect(() => {
    if (!file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file])

  const canUpload = !!file && !disabled && !uploading
  const isImage = useMemo(() => !!file?.type?.startsWith('image/'), [file])
  const isVideo = useMemo(() => !!file?.type?.startsWith('video/'), [file])
  const inputRef = useRef<HTMLInputElement>(null)

  const pickFile = () => inputRef.current?.click()

  const handleDrop: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
    e.stopPropagation()
    const f = e.dataTransfer.files?.[0]
    if (f) setFile(f)
  }

  const handleDragOver: React.DragEventHandler<HTMLDivElement> = (e) => {
    e.preventDefault()
  }

  const clearFile = () => {
    setFile(null)
    setMessage('')
    setProgress(0)
  }

  const handleUpload = async () => {
    if (!file) return
    try {
      setUploading(true)
      setProgress(0)
      setMessage('')
      const res = await uploadFile(uploadUrl, file, {
        onProgress: (p: number) => setProgress(p),
        query: buildQueryParams({ destination: 'FB_ADS' }),
      })
      setMessage(`✅ Uploaded: ${res?.filename ?? file.name}`)
      onUploaded?.(res)
    } catch (e: any) {
      const err = e instanceof Error ? e : new Error(e?.message || 'Upload failed')
      setMessage(`❌ ${err.message}`)
      onError?.(err)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={clsx('rounded-df border border-line bg-white', className)}>
      {/* Header */}
      <div className="px-4 pt-4">
        <h4 className="text-sm font-semibold text-slate-800">Tải file nội bộ</h4>
        <p className="text-xs text-slate-500 mt-0.5">Ảnh hoặc video. Kéo thả hoặc chọn từ máy.</p>
      </div>

      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className={clsx(
          'mx-4 my-3 rounded-df border-2 border-dashed transition',
          'bg-slate-50/60 hover:bg-slate-50',
          file ? 'border-slate-200' : 'border-slate-300',
          disabled ? 'opacity-60 pointer-events-none' : 'cursor-pointer',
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
            accept={accept}
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            disabled={disabled}
          />
        </div>
      </div>

      {/* Preview + Actions */}
      {file && (
        <div className="px-4 mt-3">
          <div className="flex items-center gap-3">
            <div className="relative w-20 aspect-square rounded-df overflow-hidden border bg-slate-100">
              {previewUrl ? (
                isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={file.name}
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : isVideo ? (
                  <video
                    src={previewUrl}
                    className="absolute inset-0 w-full h-full object-cover"
                    muted
                  />
                ) : (
                  <div className="absolute inset-0 grid place-items-center text-xs text-slate-500">
                    FILE
                  </div>
                )
              ) : (
                <div className="absolute inset-0 grid place-items-center text-xs text-slate-500">
                  ...
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 mb-4">
              <div className="truncate text-sm font-medium text-slate-800">{file.name}</div>
              <div className="text-xs text-slate-500">
                {(file.size / 1024 / 1024).toFixed(2)} MB • {file.type || 'unknown'}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUpload}
                  disabled={!canUpload}
                  className={clsx(
                    'inline-flex items-center gap-2 rounded-df px-3 py-1.5 text-sm text-white',
                    'bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed',
                  )}
                >
                  {uploading && (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/60 border-t-transparent" />
                  )}
                  Upload file
                </button>
                <button
                  type="button"
                  onClick={clearFile}
                  className="text-sm text-slate-600 hover:text-slate-900"
                >
                  Xóa file
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Progress */}
      {progress > 0 && progress < 100 && (
        <div className="px-4 mt-4">
          <div
            className="relative h-2 w-full overflow-hidden rounded-full bg-slate-200"
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full w-0 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 transition-[width]"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-1 text-right text-xs text-slate-500">{Math.round(progress)}%</div>
        </div>
      )}

      {/* Message */}
      {message && (
        <div className="px-4 py-3 mt-3 border-t bg-slate-50 rounded-b-xl text-sm">{message}</div>
      )}
    </div>
  )
}
