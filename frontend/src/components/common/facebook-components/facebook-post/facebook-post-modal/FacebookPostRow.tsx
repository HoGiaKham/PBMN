"use client"

import { FacebookPagePost } from "@/features/facebook/types"
import { formatDate } from "@/lib/server"
import React from "react"
import { EligibilityStatus } from "./EligibilityStatus"
import { Link, MessageCircle, ThumbsUp } from "lucide-react"

export default function FacebookPostRow({
  post,
  selected,
  onSelect,
}: {
  post: FacebookPagePost
  selected: boolean
  onSelect: (post: FacebookPagePost) => void
}) {
  const onRowClick = React.useCallback((post: FacebookPagePost) => onSelect(post), [onSelect])

  // FB eligibility tổng quát
  const fbEligible =
    typeof post.is_eligible_for_promotion === "boolean"
      ? post.is_eligible_for_promotion
      : post.promotion_status === "eligible"

  // IG eligibility riêng
  const igEligible =
    typeof (post as any).is_instagram_eligible === "boolean"
      ? (post as any).is_instagram_eligible
      : undefined

  // số liệu tương tác
  const likeCount = post.reactions?.summary?.total_count ?? 0
  const commentCount = post.comments?.summary?.total_count ?? 0
  const shareCount = post.shares?.count ?? 0

  return (
    <tr
      onClick={() => onRowClick(post)}
      className="hover:bg-slate-50 even:bg-slate-50 cursor-pointer"
    >
      {/* Chọn */}
      <td className="px-4 py-2.5 text-center border-r border-b border-line">
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="radio"
            name="post-select"
            checked={selected}
            onChange={(e) => {
              e.stopPropagation()
              onSelect(post)
            }}
            className="h-4 w-4"
          />
        </label>
      </td>

      {/* Nội dung + trạng thái */}
      <td className="px-4 py-2.5 border-r border-b border-line align-top min-w-[425px] max-w-[425px]">
        <div className="flex gap-2 items-start">
          {/* thumbnail 50px */}
          <div className="w-[50px] h-[50px] min-w-[50px] min-h-[50px] rounded border border-line bg-gray-100 overflow-hidden">
            {post.full_picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={post.full_picture}
                alt=""
                className="w-full h-full object-cover"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                No image
              </div>
            )}
          </div>

          {/* text + badges */}
          <div className="flex-1 min-w-0">
            <p className="mb-2 text-[0.8rem] text-slate-700 font-medium line-clamp-1">
              {post.message || "(Không có nội dung)"}
            </p>

            <div className="flex items-center gap-6">
              {/* hiển thị tương tác */}
              <div className="flex gap-5 mt-1 text-[0.75rem] text-slate-600">
                <div className="flex items-center gap-1.5">
                  <ThumbsUp size={13} />
                  <p className="leading-none">
                    {likeCount}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <MessageCircle size={13} />
                  <p className="leading-none">
                    {commentCount}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Link size={13} />
                  <p className="leading-none">
                    {shareCount}
                  </p>
                </div>
              </div>
              <EligibilityStatus fbEligible={fbEligible} igEligible={igEligible} />
            </div>
          </div>
        </div>
      </td>

      {/* ID */}
      <td className="text-[0.8rem] px-4 py-2.5 border-r border-b border-line align-top text-slate-600">
        {post.id.split("_")?.[1]}
      </td>

      {/* Thời gian */}
      <td className="text-[0.8rem] px-4 py-2.5 border-r border-b border-line align-top text-slate-600">
        {post.created_time && formatDate(post.created_time)}
      </td>

      {/* Link */}
      <td className="px-4 py-2.5 border-r border-b border-line align-top">
        {post.permalink_url ? (
          <a
            href={post.permalink_url}
            target="_blank"
            rel="noreferrer"
            className="text-[0.8rem] text-blue-600 underline"
            onClick={(e) => e.stopPropagation()}
          >
            Mở bài viết
          </a>
        ) : (
          <span className="text-[0.8rem] text-slate-500">—</span>
        )}
      </td>
    </tr>
  )
}
