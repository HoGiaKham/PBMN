"use client"

import type { LightboxFile } from "@/components/common/modal/MediaLightbox"
import type { FacebookVideo } from "@/features/facebook/types"
import { useFacebookVideosInfiniteQuery } from "@/hooks/queries/infinite/useFacebookVideosInfiniteQuery"
import { useEffect, useState } from "react"
import MediaFileItem from "./MediaFileItem"
import type { UnifiedMediaFile } from "@/lib/shared/types/unified-file.type"

function mapFacebookVideo(video: FacebookVideo): UnifiedMediaFile {
  return {
    id: video.id,
    name: video.title ?? "Không có tiêu đề",
    url: video.source,
    previewImage: video.picture,
    mimeType: "video/facebook",
    sourceType: "facebook-video",
  }
}

function mapLightboxFile(video: FacebookVideo): LightboxFile | null {
  if (!video.source) return null
  return {
    url: video.source,
    type: "video",
    mimeType: "video/facebook",
    alt: video.title,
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

export default function FacebookVideosTab({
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
    useFacebookVideosInfiniteQuery({
      accountId,
      internalAccountId,
      internalAdChannelId,
      accessToken,
      fields: ["id", "title", "picture", "source", "created_time", "length"].join(","),
      limit: 60,
    })
  const [selected, setSelected] = useState<UnifiedMediaFile[]>([])

  useEffect(() => {
    if (refreshKey !== undefined) {
      refetch()
    }
  }, [refreshKey, refetch])

  if (isLoading) return <p>Đang tải video...</p>

  const videos = data?.pages.flatMap((p) => p.data) || []
  if (!videos.length) return <p>Chưa có video nào.</p>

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
        {videos.map((video) => {
          const unified = mapFacebookVideo(video)
          const lightbox = mapLightboxFile(video)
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
