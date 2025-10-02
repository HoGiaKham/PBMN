"use client"

import { LightboxFile } from "@/components/common/modal/MediaLightbox"
import { UnifiedMediaFile } from "@/components/common/upload-file-modal/UploadFileModal"
import { useFacebookImagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookImagesInfiniteQuery"
import Image from "next/image"

// Mapper FacebookImage → UnifiedMediaFile
function mapFacebookImage(img: any): UnifiedMediaFile {
  return {
    id: img.hash ?? img.id,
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
  accountId?: string
  internalAccountId?: number
  internalAdChannelId?: number
  onPreviewFile: (file: LightboxFile) => void
  onSelectFile: (file: UnifiedMediaFile) => void
}

export default function FacebookImagesTab({
  accessToken,
  accountId,
  internalAccountId,
  internalAdChannelId,
  onPreviewFile,
  onSelectFile,
}: Props) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useFacebookImagesInfiniteQuery({
      internalAccountId,
      internalAdChannelId,
      accountId,
      accessToken,
      fields: ["hash", "url", "name"].join(","), // các field Facebook trả về cho adimages
      limit: 20,
    })

  if (isLoading) return <p>Đang tải ảnh...</p>

  const images = data?.pages.flatMap((page) => page.data) || []
  if (!images.length) return <p>Không có ảnh nào.</p>

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {images.map((img) => {
          const unified = mapFacebookImage(img)
          const lightbox = mapLightboxFile(img)
          return (
            <div
              key={unified.id}
              className="border border-[#E2E8F0] rounded-2xl bg-white flex flex-col"
            >
              {/* Preview */}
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
              </div>

              {/* Info */}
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
