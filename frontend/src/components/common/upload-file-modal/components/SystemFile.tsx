"use client"

import type { UploadFile } from "@/features/file-upload/types/upload-file"
import { useFilesQuery } from "@/features/file-upload/queries"
import { useTablePagination } from "@/hooks/useTablePagination"
import { getRuntimeConfig } from "@/lib/server"
import { useEffect, useState } from "react"
import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"
import MediaFileItem from "./MediaFileItem"

type Props = {
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile) => void
}

export default function SystemFiles({ onPreviewFile, onSelectFile }: Props) {
  const { page, setPage, limit } = useTablePagination(1, 10)
  const { data, isLoading, isRefetching } = useFilesQuery({ page, limit })
  const { MINIO_PUBLIC_URL } = getRuntimeConfig()

  const [files, setFiles] = useState<UploadFile[]>([])

  useEffect(() => {
    if (data?.data) {
      if (page === 1) {
        setFiles(data.data)
      } else {
        setFiles((prev) => [...prev, ...data.data])
      }
    }
  }, [data, page])

  const handleLoadMore = () => {
    if (data && data.page * data.limit < data.total) {
      setPage(page + 1)
    }
  }

  const mapSystemFile = (file: UploadFile): UnifiedMediaFile => {
    const url =
      MINIO_PUBLIC_URL && file.bucket && file.relativePath
        ? `${MINIO_PUBLIC_URL}/${file.bucket}/${file.relativePath}`
        : undefined

    return {
      id: file.id,
      name: file.originalName,
      mimeType: file.mimeType,
      size: file.size,
      url,
      previewImage: url,
      sourceType: "system",
    }
  }

  const mapLightboxFile = (file: UploadFile, url?: string): LightboxFile => {
    if (!url) throw new Error("File không có url hợp lệ")

    const type = file.mimeType?.startsWith("image/")
      ? "image"
      : file.mimeType?.startsWith("video/")
        ? "video"
        : "image"

    return {
      url,
      type,
      mimeType: file.mimeType,
      alt: file.originalName,
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-10 gap-2">
        {files.map((file, i) => {
          const unified = mapSystemFile(file)
          const lightbox = unified.url ? mapLightboxFile(file, unified.url) : null

          return (
            <MediaFileItem
              key={file.id + "-" + i}
              file={unified}
              lightbox={lightbox}
              onSelect={onSelectFile}
              onPreview={onPreviewFile}
            />
          )
        })}
      </div>

      {/* Load More */}
      {data && data.page * data.limit < data.total && (
        <div className="flex justify-center mt-6">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={isLoading || isRefetching}
            className="px-3 py-1 text-[0.8rem] rounded-sm border border-line bg-white hover:bg-gray-100 disabled:opacity-50"
          >
            {isLoading || isRefetching ? "Đang tải..." : "Tải thêm"}
          </button>
        </div>
      )}
    </div>
  )
}
