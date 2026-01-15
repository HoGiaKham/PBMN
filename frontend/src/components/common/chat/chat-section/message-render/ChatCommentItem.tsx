"use client"

import { ChatFacebookProfilePicture } from "@/components/common/chat/chat-section/ChatFacebookProfilePicture"
import PreviewConversationModal from "@/components/common/chat/conversation-modal/PreviewConversationModal"
import { type FacebookMessage } from "@/features/conversation/dtos"
import {
  deleteComment,
  hideComment,
  likeComment,
} from "@/features/conversation/services/comment.service"
import clsx from "clsx"
import { memo, useMemo, useState, useEffect } from "react"
import { FiAlertCircle } from "react-icons/fi"
import { LuLoader as Loader2 } from "react-icons/lu"
import { TbHeart, TbHeartFilled, TbEye, TbEyeOff, TbTrash, TbMail } from "react-icons/tb"
import { formatChatMessageTime, isSystemMessage } from "./messageUtils"
import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"

interface ChatCommentItemProps {
  message: FacebookMessage
  status?: "sending" | "sent" | "failed"
  errorMessage?: string
  showDateSeparator?: boolean
  dateSeparatorText?: string
  isFirstInGroup?: boolean
  profilePictureUrl?: string
  accessToken?: string
  channelId?: string
  postId?: string
  channelMetadata?: Record<string, any>
  canReply?: boolean
}

// Memo component để chỉ rerender khi props thay đổi
const ChatCommentItem = memo(
  function ChatCommentItem({
    message,
    status,
    errorMessage,
    showDateSeparator = false,
    dateSeparatorText,
    isFirstInGroup = true,
    profilePictureUrl,
    accessToken,
    channelId,
    postId,
    channelMetadata,
    canReply = true,
  }: ChatCommentItemProps) {
    const [isLiked, setIsLiked] = useState(false)
    const [isHidden, setIsHidden] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [isDeleting, setIsDeleting] = useState(false)
    const [isDeleted, setIsDeleted] = useState((message as any).isDeleted || false)
    const [isPrivateReplyModalOpen, setIsPrivateReplyModalOpen] = useState(false)
    const [shouldRenderModal, setShouldRenderModal] = useState(false)

    const hasText = useMemo(() => Boolean(message.message?.trim()), [message.message])
    const systemMessage = useMemo(() => isSystemMessage(message), [message])
    const commentId = message.messageId || message.id

    // Sync isDeleted from message prop
    useEffect(() => {
      setIsDeleted((message as any).isDeleted || false)
    }, [(message as any).isDeleted])

    // Handle like comment
    const handleLike = async () => {
      if (!commentId || !channelId || isLoading || isDeleted) return

      setIsLoading(true)
      try {
        const result = await likeComment({
          commentId,
          channelId,
        })

        if (result.success) {
          setIsLiked(!isLiked)
          showSuccessToast({
            title: "Thành công",
            content: result.message || (isLiked ? "Đã bỏ thích comment" : "Đã thích comment"),
          })
        } else {
          // Trường hợp success: false nhưng không throw error
          showErrorToast({
            title: result.message || "Lỗi",
            content: result.message || "Không thể thích/bỏ thích comment",
          })
        }
      } catch (error: any) {
        // Error từ httpRequest khi success: false sẽ có structure:
        // error.message, error.errorCode, error.statusCode, error.details
        const errorTitle = error.details?.raw?.error_user_title || error?.message || "Lỗi"
        const errorContent =
          error.details?.raw?.error_user_msg || error?.message || "Không thể thích/bỏ thích comment"

        showErrorToast({
          title: errorTitle,
          content: errorContent,
        })
      } finally {
        setIsLoading(false)
      }
    }

    // Handle hide/show comment
    const handleHide = async () => {
      if (!commentId || !channelId || isLoading || isDeleted) return

      setIsLoading(true)
      try {
        const result = await hideComment({
          commentId,
          channelId,
          isHidden: !isHidden,
        })

        if (result.success) {
          setIsHidden(!isHidden)
          showSuccessToast({
            title: "Thành công",
            content: result.message || (isHidden ? "Đã hiển thị comment" : "Đã ẩn comment"),
          })
        } else {
          // Trường hợp success: false nhưng không throw error
          showErrorToast({
            title: result.message || "Lỗi",
            content: result.message || "Không thể ẩn/hiện comment",
          })
        }
      } catch (error: any) {
        // Error từ httpRequest khi success: false sẽ có structure:
        // error.message, error.errorCode, error.statusCode, error.details
        // Nếu có error.details.raw (từ Facebook API) thì ưu tiên dùng
        // Nếu không thì dùng error.message từ backend
        const errorTitle = error.details?.raw?.error_user_title || error?.message || "Lỗi"
        const errorContent =
          error.details?.raw?.error_user_msg || error?.message || "Không thể ẩn/hiện comment"

        showErrorToast({
          title: errorTitle,
          content: errorContent,
        })
      } finally {
        setIsLoading(false)
      }
    }

    // Handle delete comment
    const handleDelete = async () => {
      if (!commentId || !channelId || isDeleting || isDeleted) return

      if (!confirm("Bạn có chắc chắn muốn xóa comment này?")) {
        return
      }

      setIsDeleting(true)
      try {
        const result = await deleteComment(commentId, channelId)

        if (result.success) {
          setIsDeleted(true)
          showSuccessToast({
            title: "Thành công",
            content: result.message || "Đã xóa comment",
          })
        } else {
          // Trường hợp success: false nhưng không throw error
          showErrorToast({
            title: result.message || "Lỗi",
            content: result.message || "Không thể xóa comment",
          })
        }
      } catch (error: any) {
        // Error từ httpRequest khi success: false sẽ có structure:
        // error.message, error.errorCode, error.statusCode, error.details
        const errorTitle = error.details?.raw?.error_user_title || error?.message || "Lỗi"
        const errorContent =
          error.details?.raw?.error_user_msg || error?.message || "Không thể xóa comment"

        showErrorToast({
          title: errorTitle,
          content: errorContent,
        })
      } finally {
        setIsDeleting(false)
      }
    }

    // ✅ Nếu là system message → render dạng thông báo giữa màn hình
    if (systemMessage && message.message) {
      return (
        <div className="w-full flex justify-center mt-2 mb-4">
          <div className="text-slate-500 text-[0.8rem] font-semibold italic bg-gray-100 px-3 py-1 rounded-full whitespace-pre-wrap">
            {message.message}
          </div>
        </div>
      )
    }

    // ❌ Không có nội dung, bỏ qua
    if (!hasText) return null

    return (
      <div className="w-full">
        {/* Date Separator */}
        {showDateSeparator && dateSeparatorText && (
          <div className="flex items-center justify-center my-12 gap-4">
            <div className="h-[1px] w-full bg-slate-300" />
            <div className="min-w-max text-slate-500 text-[0.75rem] font-semibold">
              {dateSeparatorText}
            </div>
            <div className="h-[1px] w-full bg-slate-300" />
          </div>
        )}
        {/* Comment Container */}
        <div
          className={clsx(
            "group/comment",
            message.direction === "outbound" ? "flex gap-2 justify-end" : "flex flex-col",
          )}
        >
          {/* Inbound: Header với avatar, tên và time */}
          {message.direction === "inbound" && isFirstInGroup && (
            <div className="flex items-center gap-2 mb-1 mt-4">
              <ChatFacebookProfilePicture
                src={profilePictureUrl}
                alt={message.senderName || "User"}
                size={24}
                className="w-6 h-6 shrink-0"
                fallbackText={message.senderName}
              />
              <div className="text-[0.725rem] text-slate-700 font-semibold leading-none">
                {message.senderName}
              </div>
              <div className="text-[0.7rem] font-medium text-slate-400 leading-none">
                {formatChatMessageTime(message.sentAt)}
              </div>
            </div>
          )}

          {/* Comment Content Container */}
          <div
            className={clsx(
              "flex",
              message.direction === "outbound"
                ? "flex-col items-end max-w-[70%]"
                : "flex-col items-start max-w-[70%]",
              message.direction === "inbound" && "ml-8",
            )}
          >
            {/* Bubble text với status indicator */}
            {hasText && (
              <div className="relative">
                {/* Status indicator */}
                {status === "sending" && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 text-[0.8rem] font-medium flex items-center gap-1 whitespace-nowrap">
                    <Loader2 className="w-3 h-3 animate-spin text-blue-700" />
                    <span className="text-blue-700">Đang gửi</span>
                  </div>
                )}
                {status === "failed" && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 text-[0.8rem] font-medium flex items-center gap-1 whitespace-nowrap group/error cursor-help">
                    <FiAlertCircle className="w-3 h-3 text-red-700" />
                    <span className="text-red-700">Thất bại</span>
                    {errorMessage && (
                      <div className="hidden group-hover/error:block absolute right-2.5 top-full mt-1 bg-red-600 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-normal min-w-[250px] max-w-[250px] z-10">
                        {errorMessage}
                      </div>
                    )}
                  </div>
                )}

                {/* Timestamp cho outbound */}
                {message.direction === "outbound" &&
                  status !== "sending" &&
                  status !== "failed" && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-full pr-3 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                      <div className="text-[0.7rem] font-semibold text-slate-500 whitespace-nowrap">
                        {formatChatMessageTime(message.sentAt)}
                      </div>
                    </div>
                  )}

                {/* Timestamp cho inbound - hiển thị khi hover */}
                {message.direction === "inbound" && (
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-full pl-3 opacity-0 group-hover/comment:opacity-100 transition-opacity">
                    <div className="text-[0.7rem] font-semibold text-slate-500 whitespace-nowrap">
                      {formatChatMessageTime(message.sentAt)}
                    </div>
                  </div>
                )}

                {/* Container chung cho bubble và action buttons */}
                <div
                  className={clsx(
                    "rounded-md transition-opacity",
                    message.direction === "outbound"
                      ? "bg-blue-700 text-white rounded-br-sm"
                      : "bg-slate-200 text-gray-900 rounded-tl-sm",
                    status === "sending" && "opacity-70",
                    status === "failed" && "opacity-50",
                    isHidden && "opacity-50",
                  )}
                >
                  {/* Bubble */}
                  <div className="border-b border-line px-4 py-2.5 font-medium break-words words-break whitespace-pre-wrap">
                    {message.message}
                  </div>

                  {/* Action buttons - hiển thị bên dưới message luôn */}
                  {message.direction === "inbound" && (
                    <div className="flex items-center gap-2 p-1">
                      {/* Like button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleLike()
                        }}
                        disabled={isLoading || isDeleted}
                        className={clsx(
                          "outline-none p-1.5 rounded transition-all flex items-center gap-1",
                          isLiked
                            ? "text-red-600 hover:text-red-700 hover:bg-red-50"
                            : message.direction === "inbound"
                              ? "text-gray-700 hover:text-red-600 hover:bg-gray-300"
                              : "text-slate-500 hover:text-red-600 hover:bg-slate-100",
                          (isLoading || isDeleted) && "opacity-50 cursor-not-allowed",
                        )}
                        title={isDeleted ? "Comment đã bị xóa" : "Like"}
                      >
                        {isLiked ? (
                          <TbHeartFilled className="w-[17px] h-[17px]" />
                        ) : (
                          <TbHeart className="w-[17px] h-[17px]" />
                        )}
                      </button>

                      {/* Hide/Show button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleHide()
                        }}
                        disabled={isLoading || isDeleted}
                        className={clsx(
                          "outline-none p-1.5 rounded transition-all flex items-center gap-1",
                          isHidden
                            ? "text-orange-600 hover:text-orange-700 hover:bg-orange-50"
                            : message.direction === "inbound"
                              ? "text-gray-700 hover:text-orange-600 hover:bg-gray-300"
                              : "text-slate-500 hover:text-orange-600 hover:bg-slate-100",
                          (isLoading || isDeleted) && "opacity-50 cursor-not-allowed",
                        )}
                        title={
                          isDeleted ? "Comment đã bị xóa" : isHidden ? "Hiện comment" : "Ẩn comment"
                        }
                      >
                        {isHidden ? (
                          <TbEyeOff className="w-[18px] h-[18px]" />
                        ) : (
                          <TbEye className="w-[18px] h-[18px]" />
                        )}
                      </button>

                      {/* Private Reply button */}
                      {/* canReply === false nghĩa là đã có inbox conversation, button màu xanh */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setShouldRenderModal(true)
                          setIsPrivateReplyModalOpen(true)
                        }}
                        disabled={isDeleted}
                        className={clsx(
                          "outline-none p-1.5 rounded transition-all flex items-center gap-1",
                          !canReply
                            ? "text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            : message.direction === "inbound"
                              ? "text-gray-700 hover:text-blue-600 hover:bg-gray-300"
                              : "text-slate-500 hover:text-blue-600 hover:bg-blue-50",
                          isDeleted && "opacity-50 cursor-not-allowed",
                        )}
                        title={
                          isDeleted
                            ? "Comment đã bị xóa"
                            : !canReply
                              ? "Mở inbox conversation"
                              : "Nhắn tin riêng"
                        }
                      >
                        <TbMail className="w-[17px] h-[17px]" />
                      </button>

                      {/* Delete button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDelete()
                        }}
                        disabled={isDeleting || isDeleted}
                        className={clsx(
                          "outline-none p-1.5 rounded transition-all flex items-center gap-1",
                          isDeleted
                            ? "text-red-600 cursor-not-allowed"
                            : message.direction === "inbound"
                              ? "text-gray-700 hover:text-red-600 hover:bg-gray-300"
                              : "text-slate-500 hover:text-red-600 hover:bg-red-50",
                          (isDeleting || isDeleted) && "opacity-50 cursor-not-allowed",
                        )}
                        title={
                          isDeleted
                            ? (message as any).deletedByUser?.fullName
                              ? `Đã xóa bởi ${(message as any).deletedByUser.fullName}`
                              : "Đã xóa"
                            : "Xóa comment"
                        }
                      >
                        {isDeleting ? (
                          <Loader2 className="w-[17px] h-[17px] animate-spin" />
                        ) : (
                          <TbTrash className="w-[17px] h-[17px]" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Preview Conversation Modal - chỉ render khi shouldRenderModal = true */}
        {channelId && shouldRenderModal && (
          <PreviewConversationModal
            isOpen={isPrivateReplyModalOpen}
            onClose={() => {
              setIsPrivateReplyModalOpen(false)
              setShouldRenderModal(false)
            }}
            psid={message.senderPsid}
            channelId={channelId}
            commentId={commentId || ""}
            channelMetadata={channelMetadata}
            canReply={canReply}
          />
        )}
      </div>
    )
  },
  (prevProps, nextProps) => {
    // Custom comparison function để tối ưu re-render
    return (
      prevProps.message.messageId === nextProps.message.messageId &&
      prevProps.message.message === nextProps.message.message &&
      prevProps.message.direction === nextProps.message.direction &&
      prevProps.message.sentAt === nextProps.message.sentAt &&
      prevProps.message.senderName === nextProps.message.senderName &&
      prevProps.status === nextProps.status &&
      prevProps.errorMessage === nextProps.errorMessage &&
      prevProps.showDateSeparator === nextProps.showDateSeparator &&
      prevProps.dateSeparatorText === nextProps.dateSeparatorText &&
      prevProps.isFirstInGroup === nextProps.isFirstInGroup &&
      prevProps.profilePictureUrl === nextProps.profilePictureUrl &&
      prevProps.accessToken === nextProps.accessToken &&
      prevProps.channelId === nextProps.channelId &&
      prevProps.postId === nextProps.postId &&
      prevProps.canReply === nextProps.canReply &&
      (prevProps.message as any).isDeleted === (nextProps.message as any).isDeleted &&
      (prevProps.message as any).deletedByUser?.fullName ===
        (nextProps.message as any).deletedByUser?.fullName
    )
  },
)

export default ChatCommentItem
