"use client"

import { toggleBlockUser } from "@/features/channel/services/channel-service"
import { showSuccessToast, showErrorToast } from "@/components/common/ToastMessage"
import { useConversationsContext } from "@/context/ConversationsContext"
import { useState, useCallback, useMemo } from "react"
import clsx from "clsx"
import { RiUserUnfollowLine, RiUserFollowLine } from "react-icons/ri"
import { LuLoader as Loader2 } from "react-icons/lu"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { PERMISSIONS } from "@/lib/shared/permission.constants"
import { ConfirmPopup } from "@/components/common/popup/ConfirmPopup"

interface ToggleBlockUserButtonProps {
  channelId: string
  psid: string
  isBlocked?: boolean
  className?: string
}

export function ToggleBlockUserButton({
  channelId,
  psid,
  isBlocked = false,
  className,
}: ToggleBlockUserButtonProps) {
  const { currentUser } = useAuthStore()
  const [isToggling, setIsToggling] = useState(false)
  const [showConfirmPopup, setShowConfirmPopup] = useState(false)
  const { updateConversation, setSelectedId, selectedConversation } = useConversationsContext()

  // Check permission để hiển thị button
  const hasPermission = useMemo(() => {
    const permissions = currentUser?.permissions || []
    return permissions.includes(PERMISSIONS.MAIN_CHANNEL_TOGGLE_BLOCK_USER)
  }, [currentUser?.permissions])

  // Nếu không có permission thì không hiển thị button
  if (!hasPermission) {
    return null
  }

  const handleButtonClick = useCallback(() => {
    if (!channelId || !psid || isToggling) return
    setShowConfirmPopup(true)
  }, [channelId, psid, isToggling])

  const handleConfirm = useCallback(async () => {
    if (!channelId || !psid || isToggling) return

    setShowConfirmPopup(false)
    setIsToggling(true)
    try {
      const result = await toggleBlockUser(channelId, psid)

      // Cập nhật conversation trong state với isBlocked mới
      if (selectedConversation?.id) {
        updateConversation(selectedConversation.id, {
          ...selectedConversation,
          isBlocked: result.data,
        })

        // Nếu conversation đang được select, cập nhật nó
        setSelectedId(selectedConversation.id, {
          ...selectedConversation,
          isBlocked: result.data,
        })
      }

      showSuccessToast({
        title: result.data ? "Đã chặn người dùng" : "Đã bỏ chặn người dùng",
        content: result.data
          ? "Người dùng đã bị chặn và không thể gửi tin nhắn"
          : "Người dùng đã được bỏ chặn và có thể gửi tin nhắn",
      })
    } catch (error: any) {
      // Error từ httpRequest khi success: false sẽ có structure:
      // error.message, error.errorCode, error.statusCode, error.details
      // Nếu có error.details.raw (từ Facebook API) thì ưu tiên dùng
      // Nếu không thì dùng error.message từ backend
      const errorTitle =
        error.details?.raw?.error_user_title || error?.message || "Không thể thực hiện thao tác"
      const errorContent =
        error.details?.raw?.error_user_msg || error?.message || "Vui lòng thử lại sau"

      showErrorToast({
        title: errorTitle,
        content: errorContent,
      })
    } finally {
      setIsToggling(false)
    }
  }, [channelId, psid, isToggling, updateConversation, setSelectedId, selectedConversation])

  return (
    <>
      <button
        type="button"
        onClick={handleButtonClick}
        disabled={isToggling || !channelId || !psid}
        className={clsx(
          "p-1.5 rounded-full transition-all duration-200 hover:scale-110 active:scale-95",
          isBlocked
            ? "text-slate-600 hover:text-green-600 hover:bg-green-50"
            : "text-slate-600 hover:text-red-600 hover:bg-red-50",
          isToggling && "opacity-50 cursor-not-allowed",
          className,
        )}
        title={isBlocked ? "Bỏ chặn người dùng" : "Chặn người dùng"}
      >
        {isToggling ? (
          <Loader2 size={20} className="animate-spin" />
        ) : isBlocked ? (
          <RiUserFollowLine size={20} />
        ) : (
          <RiUserUnfollowLine size={20} />
        )}
      </button>

      <ConfirmPopup
        isOpen={showConfirmPopup}
        onClose={() => setShowConfirmPopup(false)}
        width={400}
      >
        <div className="p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            {isBlocked ? "Bỏ chặn người dùng" : "Chặn người dùng"}
          </h3>
          <p className="text-sm text-slate-600 mb-6">
            {isBlocked
              ? "Bạn có chắc chắn muốn bỏ chặn người dùng này? Người dùng sẽ có thể gửi tin nhắn lại."
              : "Bạn có chắc chắn muốn chặn người dùng này? Người dùng sẽ không thể gửi tin nhắn."}
          </p>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowConfirmPopup(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isToggling}
              className={clsx(
                "px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors",
                isBlocked ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700",
                isToggling && "opacity-50 cursor-not-allowed",
              )}
            >
              {isToggling ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin" />
                  Đang xử lý...
                </span>
              ) : isBlocked ? (
                "Bỏ chặn"
              ) : (
                "Chặn"
              )}
            </button>
          </div>
        </div>
      </ConfirmPopup>
    </>
  )
}
