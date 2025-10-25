"use client"

import { useFacebookVideosInfiniteQuery } from "@/hooks/queries/infinite/useFacebookVideosInfiniteQuery"
import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { LuPlay as Play } from "react-icons/lu"
import Image from "next/image"
import { FacebookVideo } from "@/features/facebook/types"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"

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
  accountId?: string
  internalAccountId?: number
  internalAdChannelId?: number
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile) => void
}

export default function FacebookVideosTab({
  accessToken,
  accountId,
  internalAccountId,
  internalAdChannelId,
  onPreviewFile,
  onSelectFile,
}: Props) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useFacebookVideosInfiniteQuery({
      accountId,
      internalAccountId,
      internalAdChannelId,
      accessToken,
      fields: ["id", "title", "picture", "source", "created_time", "length"].join(","),
      limit: 12,
    })

  if (isLoading) return <p>Đang tải video...</p>

  const videos = data?.pages.flatMap((p) => p.data) || []
  if (!videos.length) return <p>Chưa có video nào.</p>

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {videos.map((video) => {
          const unified = mapFacebookVideo(video)
          const lightbox = mapLightboxFile(video)
          return (
            <div
              key={video.id}
              className="border border-[#E2E8F0] rounded-2xl bg-white flex flex-col"
            >
              <div
                className="w-full h-[150px] flex items-center justify-center bg-white rounded-t-2xl relative overflow-hidden cursor-pointer"
                onClick={() => {
                  onSelectFile(unified)
                  if (lightbox) onPreviewFile(lightbox)
                }}
              >
                <Image
                  src={unified.previewImage ?? ""}
                  alt={unified.name}
                  fill
                  sizes="200px"
                  className="object-cover cursor-pointer select-none"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                  <Play className="text-white" size={34} />
                </div>
              </div>
              <div
                className="flex-1 space-y-1 text-sm py-[8px] px-[12px] border-t border-t-[#E2E8F0] rounded-b-2xl cursor-pointer hover:bg-slate-50"
                onClick={() => onSelectFile(unified)}
              >
                <div className="font-medium text-slate-800 truncate text-[0.8rem] select-none">
                  {unified.name}
                </div>
                <p className="text-xs text-gray-500">
                  Thời lượng: {video.length ? `${video.length}s` : "?"}
                </p>
              </div>
            </div>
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
