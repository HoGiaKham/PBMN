"use client"

import type { FacebookConversation } from "@/features/conversation/types"
import type { ConversationAdClick } from "@/features/conversation/types/conversation-metadata.type"
import { ImFacebook2 } from "react-icons/im"
import { useMemo, useState } from "react"

interface ReferralItem {
  adId: string
  postId?: string | null
  source?: string
  timestamp?: Date | string
}

interface Props {
  conversation?: FacebookConversation
  metadataAds?: ConversationAdClick[]
}

export default function ReferralSection({ conversation, metadataAds = [] }: Props) {
  const [copiedAdId, setCopiedAdId] = useState<string | null>(null)
  const [copyPosition, setCopyPosition] = useState<{ x: number; y: number } | null>(null)

  // Merge conversation.referral với metadataAds và sort theo timestamp
  const mergedReferrals = useMemo(() => {
    const referrals: ReferralItem[] = []

    // Thêm referrals từ conversation
    if (conversation?.referral && conversation.referral.length > 0) {
      conversation.referral.forEach((ref) => {
        if (ref.source === "ADS") {
          referrals.push({
            adId: ref.adId,
            postId: ref.postId,
            source: ref.source,
          })
        }
      })
    }

    // Thêm ads từ metadata
    metadataAds.forEach((ad) => {
      referrals.push({
        adId: ad.adId,
        postId: ad.postId ?? undefined,
        source: ad.source,
        timestamp: ad.timestamp,
      })
    })

    // Sort theo timestamp (mới nhất trước)
    referrals.sort((a, b) => {
      const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0
      const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0
      return timeB - timeA // Descending order
    })

    // Remove duplicates based on adId
    const uniqueReferrals = referrals.filter(
      (ref, index, self) => index === self.findIndex((r) => r.adId === ref.adId),
    )

    return uniqueReferrals
  }, [conversation?.referral, metadataAds])

  if (mergedReferrals.length === 0) {
    return null
  }

  const hasMore = mergedReferrals.length > 1
  const firstReferral = mergedReferrals[0]

  const handleCopyReferralAdId = async (
    adId: string,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    try {
      await navigator.clipboard.writeText(adId)

      // Lấy vị trí click - sử dụng clientX/clientY từ event hoặc getBoundingClientRect
      let x = event.clientX
      let y = event.clientY

      // Nếu có currentTarget, sử dụng vị trí của element để hiển thị toast ở giữa button
      if (event.currentTarget) {
        try {
          const rect = event.currentTarget.getBoundingClientRect()
          x = rect.left + rect.width / 2
          y = rect.top - 10
        } catch (e) {
          // Fallback về clientX/clientY nếu getBoundingClientRect fail
          console.warn("Failed to get bounding rect, using clientX/clientY", e)
        }
      }

      setCopyPosition({ x, y })
      setCopiedAdId(adId)

      // Ẩn thông báo sau 2 giây
      setTimeout(() => {
        setCopiedAdId(null)
        setCopyPosition(null)
      }, 2000)
    } catch (error) {
      console.error("Failed to copy referral ad id:", error)
      alert("Không thể sao chép mã quảng cáo")
    }
  }

  return (
    <>
      <div className="p-3 border-t border-line">
        <div className="flex items-center gap-2 text-[0.8rem] font-semibold">
          <ImFacebook2 className="w-4 h-4 text-blue-600" />
          <div className="flex flex-col gap-2 flex-1 relative group">
            {/* Hiển thị referral đầu tiên */}
            <button
              type="button"
              onClick={(e) => handleCopyReferralAdId(firstReferral.adId, e)}
              className="text-left tracking-tight text-slate-700 hover:text-blue-600 transition-colors cursor-pointer"
              title="Bấm để sao chép mã quảng cáo"
            >
              {firstReferral.adId}
            </button>

            {/* Hiển thị tất cả khi hover nếu có nhiều hơn 1 */}
            {hasMore && (
              <div className="absolute top-0 left-0 right-0 bg-white border border-slate-200 rounded-md shadow-lg p-2 z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none group-hover:pointer-events-auto">
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  {mergedReferrals.map((referral) => (
                    <button
                      key={referral.adId}
                      type="button"
                      onClick={(e) => handleCopyReferralAdId(referral.adId, e)}
                      className="text-left tracking-tight text-slate-700 hover:text-blue-600 transition-colors cursor-pointer text-[0.8rem]"
                      title="Bấm để sao chép mã quảng cáo"
                    >
                      {referral.adId}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Toast notification khi copy */}
      {copiedAdId && copyPosition && (
        <div
          className="fixed z-50 bg-green-500 text-white text-xs px-3 py-1.5 rounded-md shadow-lg pointer-events-none animate-in fade-in duration-200"
          style={{
            left: `${copyPosition.x}px`,
            top: `${copyPosition.y}px`,
            transform: "translateX(-50%) translateY(-100%)",
          }}
        >
          Đã sao chép!
        </div>
      )}
    </>
  )
}
