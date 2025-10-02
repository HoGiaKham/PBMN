"use client"

import InfiniteFooter from "@/components/common/InfiniteFooter"
import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import type { QuickAdsDto } from "@/features/marketing/facebook-ad/dto"
import { useFacebookPostsInfiniteQuery } from "@/hooks/queries/infinite/usePostsInfiniteQuery"
import React from "react"
import { useQuickAds } from "../../../../../app/(private)/ad-channels/components/modals/facebook-quick-create-modal/quick-ads.context"
import FacebookPostRow from "./FacebookPostRow"
import { FacebookPagePost } from "@/features/facebook/types"

type InnerProps = {
  form: QuickAdsDto
  selectedPage: AllowedChannelDto | null
}

export default function FacebookPostModal() {
  const ctx = useQuickAds()
  if (!ctx.form) return null
  return <FacebookPostInner form={ctx.form} selectedPage={ctx.selectedPage} />
}

function FacebookPostInner({ form, selectedPage }: InnerProps) {
  const { patchAd } = useQuickAds()

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isLoading, error } =
    useFacebookPostsInfiniteQuery({
      internalAccountId: 1,
      pageId: selectedPage?.channel?.providerId,
      internalPageId: selectedPage?.channel?.id,
      source: "promotable_posts",
      fields:
        "id,message,created_time,is_published,status_type,permalink_url,full_picture,attachments{media_type,media,url,unshimmed_url},is_eligible_for_promotion,promotion_status,is_instagram_eligible,reactions.summary(true).limit(0),comments.summary(true).limit(0),shares",
      limit: 30,
    })

  const posts = (data?.pages ?? []).flatMap((p) => p.data ?? [])

  // infinite scroll giống mẫu
  const containerRef = React.useRef<HTMLDivElement | null>(null)
  const sentinelRef = React.useRef<HTMLDivElement | null>(null)
  React.useEffect(() => {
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

  if (!selectedPage) return <div className="text-sm text-slate-500">Chọn Page trước đã.</div>
  if (isLoading) return <div className="text-sm">Đang tải bài viết…</div>
  if (error) return <div className="text-sm text-red-600">Lỗi: {error.message}</div>

  const handleSelectPost = (post: FacebookPagePost) => {
    console.log(post)

    patchAd({
      creative: {
        ...form.ad.creative,
        object_story_id: post.id,
        object_story_spec: undefined,
      },
    })
  }

  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between items-center">
        <p className="text-sm text-slate-900 font-semibold">Bài viết có thể quảng cáo</p>
      </div>
      <div className="overflow-hidden border border-line rounded">
        <div
          ref={containerRef}
          className="custom-scrollbar overflow-scroll"
          style={{ maxHeight: "70vh" }}
        >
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
                  selected={form.ad.creative?.object_story_id === post.id}
                  onSelect={handleSelectPost}
                />
              ))}
            </tbody>
          </table>

          <div ref={sentinelRef} className="h-1 w-full pointer-events-none" aria-hidden="true" />
        </div>

        <InfiniteFooter
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          canFetchNextPage={!!fetchNextPage}
          total={posts.length}
        />
      </div>
    </div>
  )
}
