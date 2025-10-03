"use client"

import InfiniteFooter from "@/components/common/InfiniteFooter"
import Modal from "@/components/common/modal/Modal"
import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import { FacebookPagePost } from "@/features/facebook/types"
import type { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useFacebookPostsInfiniteQuery } from "@/hooks/queries/infinite/usePostsInfiniteQuery"
import React, { useEffect, useMemo, useRef, useState } from "react"
import FacebookPostRow from "./FacebookPostRow"
import IconButton from "@/components/common/button/IconButton"
import { Save } from "lucide-react"
import Button from "@/components/common/button/Button"
import SearchInput from "@/components/common/form/SearchInput"

type FacebookPostModalProps = {
  open: boolean
  onClose: () => void

  objectStoryId?: string
  internalAccountId: number
  internalChannelId: number
  selectedPage: AllowedChannelDto | null
  onSelectPost: (post: FacebookPagePost) => void
}

export default function FacebookPostModal({
  open,
  onClose,
  objectStoryId,
  internalAccountId,
  internalChannelId,
  selectedPage,
  onSelectPost,
}: FacebookPostModalProps) {
  // ✅ State search ID
  const [searchId, setSearchId] = useState<string>("")

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useFacebookPostsInfiniteQuery({
    internalAccountId,
    internalChannelId,
    pageId: selectedPage?.channel?.providerId,
    source: "promotable_posts",
    fields:
      "id,message,created_time,is_published,status_type,permalink_url,full_picture,attachments{media_type,media,url,unshimmed_url},is_eligible_for_promotion,promotion_status,is_instagram_eligible,reactions.summary(true).limit(0),comments.summary(true).limit(0),shares",
    limit: 30,
    search: searchId || undefined,
  })

  const posts = useMemo(() => {
    return (data?.pages ?? []).flatMap((p) => p.data ?? [])
  }, [data?.pages])

  // ✅ State chọn tạm thời
  const [selectedPost, setSelectedPost] = useState<FacebookPagePost | null>(null)

  // Khi modal mở → sync post hiện tại từ form
  useEffect(() => {
    if (open && objectStoryId) {
      const found = posts.find((p) => p.id === objectStoryId) ?? null
      setSelectedPost(found)
    }
  }, [open, objectStoryId, posts])

  // infinite scroll
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const root = containerRef.current ?? undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { root, rootMargin: "600px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const handleRowClick = (post: FacebookPagePost) => {
    setSelectedPost(post)
  }

  const handleConfirm = () => {
    if (selectedPost) {
      onSelectPost(selectedPost)
    }
    onClose()
  }

  if (!selectedPage) return null

  return (
    <Modal title="Bài viết có thể quảng cáo" isOpen={open} onClose={onClose}>
      <div className="p-4">
        {/* 🔍 Search theo ID bài viết */}
        <div className="mb-3">
          <SearchInput
            placeholder="Nhập ID bài viết..."
            className="w-1/3"
            onSubmit={(val) => setSearchId(val.trim())}
          />
        </div>
        <div className="w-[70vw] h-[65vh]">
          <div className="overflow-hidden border border-line rounded">
            <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-full">
              <table className="w-full border-separate border-spacing-0" style={{ minWidth: 900 }}>
                <thead className="bg-slate-100 text-[0.875rem] text-left sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-2.5 border-r border-b border-line text-center min-w-[80px]">
                      Chọn
                    </th>
                    <th className="px-4 py-2.5 border-r border-b border-line min-w-[425px] max-w-[425px]">
                      Nội dung
                    </th>
                    <th className="px-4 py-2.5 border-r border-b border-line min-w-[160px]">ID</th>
                    <th className="px-4 py-2.5 border-r border-b border-line min-w-[160px]">
                      Thời gian
                    </th>
                    <th className="px-4 py-2.5 border-r border-b border-line min-w-[180px]">
                      Liên kết
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {posts.map((post) => (
                    <FacebookPostRow
                      key={post.id}
                      post={post}
                      selected={selectedPost?.id === post.id}
                      onSelect={handleRowClick}
                    />
                  ))}
                </tbody>
              </table>

              <div
                ref={sentinelRef}
                className="h-1 w-full pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <InfiniteFooter
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
              canFetchNextPage={!!fetchNextPage}
              total={posts.length}
            />
          </div>
        </div>
      </div>

      {/* Footer actions */}
      <div className="p-4 border-t border-line flex items-center justify-end gap-2">
        <Button variant="outline" type="button" tabIndex={-1} onClick={onClose}>
          Đóng
        </Button>
        <IconButton variant="primary" type="button" tabIndex={-1} onClick={handleConfirm}>
          <Save size={15} />
          Lưu thay đổi
        </IconButton>
      </div>
    </Modal>
  )
}
