"use client"

import IconButton from "@/components/common/button/IconButton"
import FacebookPostModal from "@/components/common/facebook-components/facebook-post-modal"
import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import type { FacebookPagePost } from "@/features/facebook/types"
import type { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useFacebookPostDetailQuery } from "@/hooks/queries/usePostsQuery"
import { LuFileText as FileText } from "react-icons/lu"
import Image from "next/image"
import { useEffect, useState } from "react"
import SearchInput from "../../form/SearchInput"

type Props = {
  form: QuickAdsDto
  selectedPage: AllowedChannelDto | null
  onClear: () => void
  onSelectPost: (post: FacebookPagePost) => void
}

export default function FacebookPost({ form, selectedPage, onClear, onSelectPost }: Props) {
  const [previewPost, setPreviewPost] = useState<FacebookPagePost | null>(null)
  const [open, setOpen] = useState(false)
  const [inputId, setInputId] = useState("")

  // 📝 Gọi API lấy chi tiết post - enabled: false để không tự động chạy
  const { data } = useFacebookPostDetailQuery(inputId ? inputId.trim() : null, {
    internalAccountId: selectedPage?.accountChannel?.accountId ?? undefined,
    internalChannelId: selectedPage?.channel?.id ?? undefined,
  })

  useEffect(() => {
    if (data) {
      setPreviewPost(data)
      onSelectPost(data)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  // Nhấn Enter trong input → trigger refetch
  const handleSubmit = async (value: string) => {
    setInputId(value)
  }

  const handleSelectPost = (post: FacebookPagePost) => {
    setPreviewPost(post)
    onSelectPost(post)
  }

  return (
    <div className="w-1/2 space-y-3">
      {/* ✅ Input nhập ID bài viết + Enter để search */}
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <SearchInput placeholder="Nhập ID bài viết" onSubmit={(value) => handleSubmit(value)} />
        </div>
      </div>

      {/* ✅ Preview bài viết đã chọn */}
      {previewPost && (
        <div className="mb-2 flex items-start gap-3 p-3 border border-line rounded bg-slate-50">
          {/* Thumbnail */}
          {previewPost?.full_picture && (
            <Image
              src={previewPost.full_picture}
              alt="Post thumbnail"
              className="w-20 h-20 object-cover rounded"
              width={40}
              height={40}
              unoptimized
            />
          )}

          {/* Nội dung */}
          <div className="flex-1">
            <p className="text-[0.775rem]">Bài viết trên Facebook</p>
            <p className="text-sm font-medium text-slate-800 line-clamp-1">
              {previewPost?.message}
            </p>
            <p className="text-xs text-slate-500 mt-1">ID: {previewPost.id}</p>
          </div>

          {/* Nút xoá chọn */}
          <button
            type="button"
            className="text-danger text-xs font-medium hover:underline"
            onClick={onClear}
          >
            Xoá
          </button>
        </div>
      )}

      {/* ✅ Nút mở modal */}
      <IconButton type="button" size="sm" variant="outline" onClick={() => setOpen(true)}>
        <FileText size={15} />
        Chọn bài viết có sẵn
      </IconButton>

      {/* ✅ Modal chọn bài viết */}
      {selectedPage?.accountChannel?.id && selectedPage?.accountChannel?.accountId && (
        <FacebookPostModal
          open={open}
          onClose={() => setOpen(false)}
          objectStoryId={form?.ad?.creative?.object_story_id}
          selectedPage={selectedPage}
          internalAccountId={selectedPage?.accountChannel?.accountId}
          internalChannelId={selectedPage?.channel?.id}
          onSelectPost={handleSelectPost}
        />
      )}
    </div>
  )
}
