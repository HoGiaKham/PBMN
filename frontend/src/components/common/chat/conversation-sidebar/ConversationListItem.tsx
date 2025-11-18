"use client"

import { FacebookConversation } from "@/features/conversation/types"
import { formatMessageTime } from "@/lib/server"
import { getFacebookProfilePictureUrl } from "@/lib/shared/utils/facebook-profile-picture"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import clsx from "clsx"
import Image from "next/image"
import { memo, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { FaSquarePhone } from "react-icons/fa6"
import { IoMdMail } from "react-icons/io"
import { LuMessageCircle as MessageCircle } from "react-icons/lu"
import { IoMdArrowDropright } from "react-icons/io"

interface ConversationListItemProps {
  conversation: FacebookConversation
  isSelected: boolean
  onSelect: (id: string, metadata: any) => void
  accessToken?: string
}

// Memo để tránh rerender không cần thiết
export const ConversationListItem = memo(function ConversationListItem({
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
  const [isImageLoaded, setIsImageLoaded] = useState(false)
  const phoneNumbers = flattenPhoneNumberVariants(conversation.phoneNumbers)

  // Generate URL trực tiếp cho Next.js API route (trả về image, không cần fetch API)
  const profilePictureUrl = useMemo(
    () =>
      hasBeenVisible || isSelected
        ? getFacebookProfilePictureUrl(conversation.psid, accessToken, { width: 44, height: 44 })
        : undefined,
    [hasBeenVisible, isSelected, conversation.psid, accessToken],
  )

  useEffect(() => {
    setIsImageLoaded(false)
  }, [profilePictureUrl])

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
  const shouldRenderMedia = hasBeenVisible || isSelected

  return (
    <div
      ref={itemRef}
      onClick={() => !isSelected && onSelect(conversation.id, { profilePictureUrl })}
      className={clsx(
        "py-3 px-2 cursor-pointer hover:bg-gray-50 border-b border-line flex items-start gap-3 transition-colors relative",
        isSelected && "!bg-blue-100",
        hasUnread && !isSelected && "bg-blue-50/50",
      )}
    >
      <div className="relative min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px]">
        {shouldRenderMedia ? (
          <>
            {!isImageLoaded && (
              <div className="absolute inset-0 rounded-full border border-line bg-slate-200 animate-pulse" />
            )}
            <Image
              src={profilePictureUrl || "/images/avatar-placeholder.png"}
              alt={conversation.userName || "User"}
              width={44}
              height={44}
              className={clsx(
                "min-w-[44px] min-h-[44px] max-w-[44px] max-h-[44px] rounded-full border border-line object-cover transition-opacity duration-150",
                !isImageLoaded && "opacity-0",
              )}
              unoptimized={!!profilePictureUrl} // Disable Next.js Image optimization cho API route (trả về image trực tiếp)
              loading="lazy"
              onLoad={() => setIsImageLoaded(true)}
              onError={(e) => {
                setIsImageLoaded(true)
                const img = e.target as HTMLImageElement
                img.src = "/images/avatar-placeholder.png"
              }}
            />
          </>
        ) : (
          <div className="absolute inset-0 rounded-full border border-line bg-slate-200 animate-pulse" />
        )}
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
            {isAssigned && conversation.assignedUser && (
              <div className="flex items-center gap-1">
                <IoMdArrowDropright className="text-slate-600" />
                <div className="text-nowrap max-w-[60px] text-[0.7rem] truncate leading-none font-semibold text-slate-600">
                  {conversation.assignedUser.fullName}
                </div>
              </div>
            )}
          </div>
          {conversation.lastMessageAt && (
            <div
              className={clsx(
                "text-[0.7rem] leading-none font-medium flex-shrink-0 select-none",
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
          <FaSquarePhone className="w-[18px] h-[17px]" />
        </div>
      )}
      <div className={clsx("", hasUnread ? "text-red-700" : "text-slate-400")}>
        {conversationType === "inbox" ? (
          <IoMdMail className="w-[18px] h-[18px]" />
        ) : (
          <MessageCircle className="h-4.5" />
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
