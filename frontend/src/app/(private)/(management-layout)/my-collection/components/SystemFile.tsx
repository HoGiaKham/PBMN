"use client"

import { UploadFile } from "@/features/file-upload/types/upload-file"
import { useFilesQuery } from "@/hooks/queries/useFilesQuery"
import { useTablePagination } from "@/hooks/useTablePagination"
import { getRuntimeConfig } from "@/lib/server"
import { LuPlay as Play } from "react-icons/lu"
import Image from "next/image"
import { useEffect, useState } from "react"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"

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
    <div className="flex-1">
      {/* Card list */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 3xl:grid-cols-6 gap-4">
        {files.map((file, i) => {
          const unified = mapSystemFile(file)
          const lightbox = unified.url ? mapLightboxFile(file, unified.url) : null

          return (
            <div
              key={file.id + "-" + i}
              className="border border-[#E2E8F0] rounded-2xl bg-white flex flex-col"
            >
              {/* Preview */}
              <div className="w-full h-[150px] flex items-center justify-center bg-white rounded-t-2xl relative overflow-hidden">
                {file.mimeType?.startsWith("image/") && unified.url ? (
                  <Image
                    src={unified.url}
                    alt={unified.name}
                    fill
                    sizes="200px"
                    className="object-cover cursor-pointer select-none"
                    onClick={() => {
                      onSelectFile(unified)
                      if (lightbox) onPreviewFile(lightbox)
                    }}
                  />
                ) : file.mimeType?.startsWith("video/") && unified.url ? (
                  <div
                    className="w-full h-full relative cursor-pointer"
                    onClick={() => {
                      onSelectFile(unified)
                      if (lightbox) onPreviewFile(lightbox)
                    }}
                  >
                    <video
                      className="w-full h-full object-cover"
                      muted
                      playsInline
                      controls={false}
                      poster="/placeholder-video.jpg"
                    >
                      <source src={unified.url} type={file.mimeType} />
                    </video>
                    <div className="absolute inset-0 flex items-center justify-center bg-[#F8FAFC]">
                      <Play className="text-[#94A3B8]" size={34} />
                    </div>
                  </div>
                ) : (
                  <span className="text-gray-500 text-sm">Không preview</span>
                )}
              </div>

              {/* Info → click để chọn detail */}
              <div
                className="flex-1 space-y-1 text-sm py-[8px] px-[12px] border-t border-t-[#E2E8F0] rounded-b-2xl cursor-pointer hover:bg-slate-50"
                onClick={() => onSelectFile(unified)}
              >
                <div className="font-medium text-slate-800 truncate text-[0.8rem] select-none">
                  {unified.name}
                </div>
              </div>
            </div>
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
