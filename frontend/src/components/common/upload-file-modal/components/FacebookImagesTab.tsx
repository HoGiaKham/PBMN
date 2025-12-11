"use client"

import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { useFacebookImagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookImagesInfiniteQuery"
import { useEffect, useState } from "react"
import MediaFileItem from "./MediaFileItem"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

// Mapper FacebookImage → UnifiedMediaFile
function mapFacebookImage(img: any): UnifiedMediaFile {
  return {
    id: img.id,
    hash: img.hash,
    name: img.name ?? "Không có tiêu đề",
    url: img.url,
    previewImage: img.url,
    mimeType: "image/facebook",
    size: undefined,
    sourceType: "facebook-image",
  }
}

// Mapper FacebookImage → LightboxFile
function mapLightboxFile(img: any): LightboxFile | null {
  if (!img.url) return null
  return {
    url: img.url,
    type: "image",
    mimeType: "image/facebook",
    alt: img.name,
  }
}

type Props = {
  accessToken?: string
  accountId: string
  internalAccountId: string
  internalAdChannelId: string
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile | UnifiedMediaFile[]) => void
  multiSelect?: boolean
  refreshKey?: number
}

export default function FacebookImagesTab({
  accessToken,
  accountId,
  internalAccountId,
  internalAdChannelId,
  onPreviewFile,
  onSelectFile,
  multiSelect = true,
  refreshKey,
}: Props) {
  const { data, refetch, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useFacebookImagesInfiniteQuery({
      internalAccountId,
      internalAdChannelId,
      accountId,
      accessToken,
      fields: ["hash", "url", "name"].join(","),
      limit: 60,
    })
  const [selected, setSelected] = useState<UnifiedMediaFile[]>([])

  useEffect(() => {
    if (refreshKey !== undefined) {
      refetch()
    }
  }, [refreshKey, refetch])

  if (isLoading) return <p>Đang tải ảnh...</p>

  const images = data?.pages.flatMap((page) => page.data) || []
  if (!images.length) return <p>Không có ảnh nào.</p>

  const toggleSelect = (file: UnifiedMediaFile) => {
    const prev = [...selected]
    let nextSelected: UnifiedMediaFile[]

    if (!multiSelect) {
      // single select
      nextSelected = prev.find((f) => f.id === file.id) ? [] : [file]
    } else {
      // multi select
      nextSelected = prev.find((f) => f.id === file.id)
        ? prev.filter((f) => f.id !== file.id)
        : [...prev, file]
    }

    setSelected(nextSelected)
    onSelectFile(nextSelected) // gửi danh sách thay vì 1 file
  }

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 xl:grid-cols-10 gap-2">
        {images.map((img) => {
          const unified = mapFacebookImage(img)
          const lightbox = mapLightboxFile(img)
          const isSelected = selected.some((f) => f.id === unified.id)

          return (
            <MediaFileItem
              key={unified.id}
              file={unified}
              lightbox={lightbox}
              onSelect={toggleSelect}
              onPreview={onPreviewFile}
              isSelected={isSelected}
            />
          )
        })}
      </div>

      {/* Nút tải thêm */}
      {hasNextPage && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="px-3 py-1 text-[0.8rem] rounded-sm border border-line bg-white hover:bg-gray-100 disabled:opacity-50"
          >
            {isFetchingNextPage ? "Đang tải..." : "Tải thêm"}
          </button>
        </div>
      )}
    </div>
  )
}
