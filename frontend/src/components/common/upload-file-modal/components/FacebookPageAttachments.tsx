"use client"

import {
  getPageAttachments,
  uploadFacebookMessageAttachments,
} from "@/features/facebook/services/facebook-attachments.service"
import type { UploadFileMetadata } from "@/features/facebook/services/facebook-attachments.service"
import { LOCALE, PAGE_ATTACHMENTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { getPublicUrl, getRelativePath } from "@/lib/server/getPublicUrl"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"
import { useQuery } from "@tanstack/react-query"
import Image from "next/image"
import { useCallback, useRef, useState } from "react"
import {
  LuCheck as Check,
  LuFile as File,
  LuImage,
  LuUpload as Upload,
  LuVideo as Video,
  LuX as X,
} from "react-icons/lu"
import Button from "../../button/Button"
import { showToast } from "../../ToastMessage"

interface FacebookPageAttachmentsProps {
  onSelectFile: (files: UnifiedMediaFile | UnifiedMediaFile[]) => void
  multiple?: boolean
  pageId?: string
  accessToken?: string
}

export default function FacebookPageAttachments({
  onSelectFile,
  multiple = true,
  pageId,
  accessToken,
}: FacebookPageAttachmentsProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    data: attachments = [],
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [PAGE_ATTACHMENTS_KEY, pageId],
    queryFn: () => {
      if (!pageId) return Promise.resolve([])
      return getPageAttachments(pageId)
    },
    enabled: !!pageId,
    staleTime: 30000,
    ...queryClientParams,
  })

  // Handle file selection from input
  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || [])
      if (files.length === 0) return

      if (!multiple && files.length > 1) {
        showToast({
          status: "failed",
          title: "Lỗi",
          content: "Chỉ được chọn 1 file",
        })
        return
      }

      setSelectedFiles(files)
    },
    [multiple],
  )

  // Handle upload
  const handleUpload = useCallback(async () => {
    if (selectedFiles.length === 0) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Chưa chọn file nào",
      })
      return
    }

    if (!pageId || !accessToken) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Thiếu thông tin Page ID hoặc Access Token",
      })
      return
    }

    setUploading(true)

    try {
      const attachmentsResult = await uploadFacebookMessageAttachments(
        selectedFiles,
        pageId,
        accessToken,
      )

      console.log(attachmentsResult)

      showToast({
        status: "success",
        title: "Upload thành công",
        content: `Đã upload ${attachmentsResult.length} file lên Facebook`,
      })

      // Clear selected files
      setSelectedFiles([])
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }

      // Refresh list
      await refetch()
    } catch (error: any) {
      console.error("Upload failed:", error)
      showToast({
        status: "failed",
        title: "Lỗi upload",
        content: error.message || "Không thể upload files",
      })
    } finally {
      setUploading(false)
    }
  }, [selectedFiles, pageId, accessToken, refetch])

  // Handle remove file from selection
  const handleRemoveFile = useCallback((index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index))
  }, [])

  // Convert UploadFileMetadata to UnifiedMediaFile
  const convertToUnifiedFile = useCallback((attachment: UploadFileMetadata): UnifiedMediaFile => {
    // hash field chứa Facebook attachment ID

    let sourceType: "system" | "facebook-video" | "facebook-image" = "system"
    if (attachment.mimeType.startsWith("image/")) {
      sourceType = "facebook-image"
    } else if (attachment.mimeType.startsWith("video/")) {
      sourceType = "facebook-video"
    }

    // Construct MinIO URL từ bucket và relativePath
    const url = getPublicUrl(attachment.bucket, attachment.relativePath)
    const relativePath = getRelativePath(attachment.bucket, attachment.relativePath)

    return {
      id: attachment.id, // Upload file ID (DB ID)
      name: attachment.filename,
      mimeType: attachment.mimeType,
      size: attachment.size,
      url: relativePath, // MinIO relativePath để preview
      previewImage: url, // Public URL để preview
      hash: attachment.hash ?? undefined, // Facebook attachment ID (nếu có)
      sourceType,
    }
  }, [])

  // Handle select uploaded attachment
  const handleSelectUploaded = useCallback(
    (attachment: UploadFileMetadata) => {
      const newSelected = new Set(selectedIds)

      if (multiple) {
        if (newSelected.has(attachment.id)) {
          newSelected.delete(attachment.id)
        } else {
          newSelected.add(attachment.id)
        }
        setSelectedIds(newSelected)

        const selectedAttachments = attachments
          .filter((a) => newSelected.has(a.id))
          .map(convertToUnifiedFile)
        onSelectFile(selectedAttachments)
      } else {
        setSelectedIds(new Set([attachment.id]))
        onSelectFile(convertToUnifiedFile(attachment))
      }
    },
    [selectedIds, multiple, attachments, onSelectFile, convertToUnifiedFile],
  )

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith("image/")) return <LuImage className="w-5 h-5" />
    if (mimeType.startsWith("video/")) return <Video className="w-5 h-5" />
    return <File className="w-5 h-5" />
  }

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleDateString(LOCALE, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <div className="py-3 space-y-6">
      {/* Upload Section */}
      <div>
        <h3 className="text-sm font-semibold text-slate-700 mb-3">Upload file mới</h3>

        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Upload Area */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-line rounded-lg p-6 text-center cursor-pointer hover:border-primary transition"
        >
          <Upload className="w-10 h-10 mx-auto text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-700">Click để chọn file</p>
          <p className="text-xs text-slate-400 mt-1">
            {multiple ? "Hỗ trợ chọn nhiều files" : "Chỉ chọn 1 file"}
          </p>
        </div>

        {/* Selected Files Preview */}
        {selectedFiles.length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-600">
                {selectedFiles.length} file đã chọn
              </p>
              <Button
                onClick={handleUpload}
                disabled={uploading || !pageId || !accessToken}
                variant="primary"
                size="sm"
              >
                {uploading ? "Đang upload..." : "Upload lên Facebook"}
              </Button>
            </div>

            {selectedFiles.map((file, index) => (
              <div
                key={index}
                className="flex items-center gap-2 p-2 bg-slate-50 rounded border border-line"
              >
                {file.type.startsWith("image/") && (
                  <div className="w-10 h-10 rounded overflow-hidden bg-slate-200 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={URL.createObjectURL(file)}
                      alt={file.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700 truncate">{file.name}</p>
                  <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveFile(index)
                  }}
                  disabled={uploading}
                  className="p-1 hover:bg-slate-200 rounded transition disabled:opacity-50"
                >
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Warning if no credentials */}
        {(!pageId || !accessToken) && (
          <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
            ⚠️ Cần thông tin Page ID và Access Token để upload
          </div>
        )}
      </div>

      {/* Divider */}
      <div className="border-t border-line" />

      {/* Uploaded Files List */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-700">
            Files đã upload ({attachments.length})
          </h3>
          <button
            onClick={() => refetch()}
            className="text-xs text-primary hover:text-primary-dark transition"
          >
            Làm mới
          </button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        ) : attachments.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-slate-400">
            <File className="w-10 h-10 mb-2 text-slate-300" />
            <p className="text-xs">Chưa có file nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2.5">
            {attachments.map((attachment) => {
              const isSelected = selectedIds.has(attachment.id)
              const isImage = attachment.mimeType.startsWith("image/")

              const url = getPublicUrl(attachment.bucket, attachment.relativePath)

              return (
                <div
                  key={attachment.id}
                  onClick={() => handleSelectUploaded(attachment)}
                  className={`
                    relative group cursor-pointer rounded-md border-2 transition-all
                    ${isSelected ? "border-primary" : "border-line bg-white hover:border-slate-300"}
                  `}
                >
                  {/* Preview */}
                  <div className="aspect-video bg-slate-100 rounded-t-md overflow-hidden relative">
                    {isImage ? (
                      url ? (
                        <Image
                          src={url}
                          alt={attachment.filename || "attachment"}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full text-slate-400">
                          <LuImage className="w-8 h-8" />
                        </div>
                      )
                    ) : (
                      <div className="flex items-center justify-center h-full text-slate-400">
                        {getFileIcon(attachment.mimeType)}
                      </div>
                    )}

                    {/* Check Icon - Top Right Corner */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary shadow-lg flex items-center justify-center border-2 border-white">
                        <Check className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-2">
                    <p className="text-xs font-medium text-slate-700 truncate">
                      {attachment.filename}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-[0.7rem] text-slate-400">
                        {formatFileSize(attachment.size)}
                      </span>
                      <span className="text-[0.7rem] text-slate-400">
                        {formatDate(attachment.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
