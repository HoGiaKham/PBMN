"use client"

import { useFacebookVideosInfiniteQuery } from "@/hooks/queries/useFacebookVideosInfiniteQuery"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { Play } from "lucide-react"
import Image from "next/image"
import { FacebookVideo } from "@/features/facebook/types"
import { UnifiedMediaFile } from "./UploadFileModal"
import { useEffect, useState } from "react"
import MediaFileItem from "./MediaFileItem"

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
  internalAccountId: number
  internalAdChannelId: number
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile | UnifiedMediaFile[]) => void
  multiSelect?: boolean
}

export default function FacebookVideosTab({
  accessToken,
  accountId,
  internalAccountId,
  internalAdChannelId,
  onPreviewFile,
  onSelectFile,
  multiSelect = true,
}: Props) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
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
    console.log(selected)
  }, [selected])

  if (isLoading) return <p>Đang tải video...</p>

  const videos = data?.pages.flatMap((p) => p.data) || []
  if (!videos.length) return <p>Chưa có video nào.</p>

  const toggleSelect = (file: UnifiedMediaFile) => {
    setSelected((prev) => {
      // Nếu multiSelect = false thì chỉ giữ 1 file duy nhất trong selected
      if (!multiSelect) {
        return prev.find((f) => f.id === file.id) ? [] : [file]
      }

      // Multi select: toggle on/off trong danh sách
      return prev.find((f) => f.id === file.id)
        ? prev.filter((f) => f.id !== file.id)
        : [...prev, file]
    })

    // Callback khi single select
    if (!multiSelect) {
      onSelectFile(file)
    }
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
            className="px-4 py-1.5 text-sm rounded-full border border-line bg-white hover:bg-gray-100 disabled:opacity-50"
          >
            {isFetchingNextPage ? "Đang tải..." : "Tải thêm"}
          </button>
        </div>
      )}
    </div>
  )
}
