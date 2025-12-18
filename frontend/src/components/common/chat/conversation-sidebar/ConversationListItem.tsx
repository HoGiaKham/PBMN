"use client"

import { ConversationFacebookProfilePicture } from "@/components/common/chat/conversation-sidebar/ConversationFacebookProfilePicture"
import type { FacebookConversation } from "@/features/conversation/types"
import { useFacebookProfilePicture } from "@/hooks/queries/useFacebookProfilePicture"
import { formatMessageTime } from "@/lib/server"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import clsx from "clsx"
import { memo, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { FaSquarePhone } from "react-icons/fa6"
import { IoMdArrowDropright, IoMdMail } from "react-icons/io"
import { TbMessageCircleFilled } from "react-icons/tb"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"

interface ConversationListItemProps {
  conversation: FacebookConversation
  isSelected: boolean
  onSelect: (id: string, metadata: any) => void
  accessToken?: string
}

// Component function để có thể memo với comparison
function ConversationListItemComponent({
  conversation,
  isSelected,
  onSelect,
  accessToken,
}: ConversationListItemProps) {
  const hasUnread = conversation.isRead === false && conversation.unreadCount > 0
  const [showTagsTooltip, setShowTagsTooltip] = useState(false)
  const [tooltipPosition, setTooltipPosition] = useState({ top: 0, left: 0 })
  const buttonRef = useRef<HTMLDivElement>(null)
  const itemRef = useRef<HTMLDivElement | null>(null)
  const observerRef = useRef<IntersectionObserver | null>(null)
  const [isInView, setIsInView] = useState(false)
  const [hasBeenVisible, setHasBeenVisible] = useState(false)
  const phoneNumbers = flattenPhoneNumberVariants(conversation.phoneNumbers)
  const shouldRenderMedia = hasBeenVisible || isSelected
  const { currentUser } = useAuthStore()
  const isAssignedToMe = conversation.assignedUserId === currentUser?.id

  // Lấy profilePictureData để truyền vào onSelect callback
  const { data: profilePictureData } = useFacebookProfilePicture(conversation.psid, accessToken, {
    enabled: shouldRenderMedia,
    width: 44,
    height: 44,
  })

  useEffect(() => {
    if (showTagsTooltip && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setTooltipPosition({
        top: rect.bottom + 4,
        left: rect.left + rect.width / 2,
      })
    }
  }, [showTagsTooltip])

  useEffect(() => {
    if (hasBeenVisible) {
      setIsInView(false)
      setShowTagsTooltip(false)
      observerRef.current?.disconnect()
      observerRef.current = null
      return
    }

    const element = itemRef.current
    if (!element) return

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        const visible = entry?.isIntersecting ?? false
        setIsInView(visible)
        if (visible) {
          setHasBeenVisible(true)
          observer.disconnect()
          observerRef.current = null
        }
      },
      {
        rootMargin: "64px",
      },
    )

    observerRef.current = observer
    observer.observe(element)

    return () => {
      observer.disconnect()
      if (!hasBeenVisible) {
        observerRef.current = null
      }
    }
  }, [hasBeenVisible])

  useEffect(() => {
    if (!isInView && showTagsTooltip) {
      setShowTagsTooltip(false)
    }
  }, [isInView, showTagsTooltip])

  const isAssigned = !!conversation.assignedUserId

  return (
    <div
      ref={itemRef}
      onClick={() =>
        !isSelected && onSelect(conversation.id, { profilePictureUrl: profilePictureData?.url })
      }
      className={clsx(
        "py-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-line border-l-4 flex items-start gap-3 transition-colors relative",
        "border-l-transparent", // Border left mặc định transparent để không làm layout thụt vào
        isSelected && "!bg-blue-100 !border-l-blue-800", // Active: background đỏ nhẹ, border left đỏ đậm
        hasUnread && !isSelected && "bg-blue-50/40",
      )}
    >
      <div className="relative min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px]">
        <ConversationFacebookProfilePicture
          psid={conversation.psid}
          accessToken={accessToken}
          enabled={shouldRenderMedia}
          size={44}
          alt={conversation.userName || "User"}
          className="min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px]"
        />
        {hasUnread && (
          <div className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 bg-blue-800 text-white rounded-full border-2 border-white flex items-center justify-center text-[0.675rem] font-bold leading-none">
            <p className="mt-0.5">{conversation.unreadCount}</p>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-5 pb-0.5">
          <div className="flex items-center gap-1">
            <div
              className={clsx(
                "flex-1 text-[0.825rem] line-clamp-1",
                hasUnread ? "font-bold" : "font-medium",
              )}
            >
              {conversation.userName || "Người dùng ẩn danh"}
            </div>
          </div>
          {conversation.lastMessageAt && (
            <div
              className={clsx(
                "text-[0.7rem] leading-none font-medium shrink-0 select-none",
                hasUnread ? "text-blue-600" : "text-slate-500",
              )}
            >
              {formatMessageTime(conversation.lastMessageAt)}
            </div>
          )}
        </div>

        <div className="flex items-center w-full gap-1 mt-1">
          <div
            className={clsx(
              "flex-1 text-[0.725rem] line-clamp-1 max-w-[250px] select-none",
              hasUnread ? "font-semibold text-slate-700" : "font-medium text-slate-500",
            )}
          >
            {" "}
            {conversation.snippet || "..."}
          </div>
        </div>

        <div className="flex items-center justify-between mt-2">
          {/* Tags */}
          <div className="flex flex-1 gap-1.5 items-center flex-wrap">
            {isAssigned && conversation.assignedUser && (
              <div
                className={clsx(
                  "text-nowrap max-w-[100px] px-2 pt-[4px] pb-[3.5px] text-[0.65rem] truncate font-medium text-white leading-none rounded-full",
                  isAssignedToMe
                    ? "bg-gradient-to-r from-purple-500 to-indigo-600"
                    : "bg-gradient-to-r from-orange-500 to-pink-600",
                )}
              >
                {conversation.assignedUser.fullName}
              </div>
            )}
            {conversation.tags && conversation.tags.length > 0 && (
              <>
                {conversation.tags.slice(0, 2).map((tag) => (
                  <div
                    key={tag.id}
                    className="text-nowrap max-w-[100px] px-2 pt-[4px] pb-[3.5px] text-[0.65rem] truncate font-medium text-white leading-none rounded-full"
                    style={{ backgroundColor: tag.color }}
                  >
                    {tag.name}
                  </div>
                ))}
                {conversation.tags.length > 2 && (
                  <>
                    <div
                      ref={buttonRef}
                      onMouseEnter={() => setShowTagsTooltip(true)}
                      onMouseLeave={() => setShowTagsTooltip(false)}
                      className="px-2 py-1 text-[0.65rem] font-medium bg-slate-400 text-white leading-none rounded-full cursor-default"
                    >
                      +{conversation.tags.length - 2}
                    </div>

                    {showTagsTooltip &&
                      typeof window !== "undefined" &&
                      createPortal(
                        <div
                          className="fixed z-[9999] pointer-events-none"
                          style={{
                            top: `${tooltipPosition.top}px`,
                            left: `${tooltipPosition.left}px`,
                            transform: "translateX(-50%)",
                          }}
                        >
                          <div className="bg-white border border-line text-white text-[0.7rem] px-3 py-2 rounded-df shadow-xl max-w-[240px]">
                            <div className="flex flex-wrap gap-1.5">
                              {conversation.tags.slice(2).map((tag) => (
                                <span
                                  key={tag.id}
                                  className="px-2 py-0.5 rounded-df text-[0.65rem] font-medium text-white"
                                  style={{ backgroundColor: tag.color }}
                                >
                                  {tag.name}
                                </span>
                              ))}
                            </div>
                          </div>
                          {/* Arrow */}
                          <div className="absolute left-1/2 -translate-x-1/2 -top-1 w-2 h-2 bg-white rotate-44"></div>
                        </div>,
                        document.body,
                      )}
                  </>
                )}
              </>
            )}
          </div>
          <ConversationTypeBadge
            phoneNumbers={phoneNumbers}
            conversationType={conversation.conversationType}
            hasUnread={hasUnread}
          />
        </div>
      </div>
    </div>
  )
}

// Memo với comparison function để tránh re-render không cần thiết
export const ConversationListItem = memo(ConversationListItemComponent, (prevProps, nextProps) => {
  // Early return nếu các props cơ bản khác nhau
  if (
    prevProps.isSelected !== nextProps.isSelected ||
    prevProps.accessToken !== nextProps.accessToken ||
    prevProps.onSelect !== nextProps.onSelect
  ) {
    return false
  }

  // So sánh conversation object bằng các field quan trọng
  const prevConv = prevProps.conversation
  const nextConv = nextProps.conversation

  // So sánh ID trước (nhanh nhất)
  if (prevConv.id !== nextConv.id) {
    return false
  }

  // So sánh các field đơn giản
  if (
    prevConv.isRead !== nextConv.isRead ||
    prevConv.unreadCount !== nextConv.unreadCount ||
    prevConv.userName !== nextConv.userName ||
    prevConv.snippet !== nextConv.snippet ||
    prevConv.lastMessageAt !== nextConv.lastMessageAt ||
    prevConv.assignedUserId !== nextConv.assignedUserId ||
    prevConv.conversationType !== nextConv.conversationType
  ) {
    return false
  }

  // So sánh assignedUser
  if (prevConv.assignedUser?.fullName !== nextConv.assignedUser?.fullName) {
    return false
  }

  // So sánh tags (chỉ so sánh length và IDs để tránh deep comparison)
  const prevTagsLength = prevConv.tags?.length ?? 0
  const nextTagsLength = nextConv.tags?.length ?? 0
  if (prevTagsLength !== nextTagsLength) {
    return false
  }
  if (prevTagsLength > 0 && prevConv.tags && nextConv.tags) {
    for (let i = 0; i < prevTagsLength; i++) {
      if (prevConv.tags[i]?.id !== nextConv.tags[i]?.id) {
        return false
      }
    }
  }

  // So sánh phoneNumbers (tối ưu hơn JSON.stringify)
  const prevPhoneLength = prevConv.phoneNumbers?.length ?? 0
  const nextPhoneLength = nextConv.phoneNumbers?.length ?? 0
  if (prevPhoneLength !== nextPhoneLength) {
    return false
  }
  if (prevPhoneLength > 0 && prevConv.phoneNumbers && nextConv.phoneNumbers) {
    for (let i = 0; i < prevPhoneLength; i++) {
      if (prevConv.phoneNumbers[i] !== nextConv.phoneNumbers[i]) {
        return false
      }
    }
  }

  // Tất cả đều giống nhau, không cần re-render
  return true
})

const ConversationTypeBadge = ({
  conversationType,
  phoneNumbers,
  hasUnread,
}: {
  conversationType: "inbox" | "comment"
  phoneNumbers: string[]
  hasUnread: boolean
}) => {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {phoneNumbers.length > 0 && (
        <div className="text-green-700">
          <FaSquarePhone className="w-[16px] h-[16px]" />
        </div>
      )}
      <div className={clsx("", hasUnread ? "text-red-700" : "text-slate-400")}>
        {conversationType === "inbox" ? (
          <IoMdMail className="w-[18px] h-[18px]" />
        ) : (
          <TbMessageCircleFilled className="w-[18px] h-[18px]" />
        )}
      </div>
    </div>
  )
}

export const ConversationListItemSkeleton = memo(function ConversationListItemSkeleton() {
  return (
    <div className="py-3 px-2 border-b border-line flex items-start gap-3 animate-pulse">
      <div className="min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] rounded-full border border-line bg-slate-200" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-slate-200 rounded w-1/3" />
        <div className="h-3 bg-slate-200 rounded w-2/3" />
      </div>
    </div>
  )
})
