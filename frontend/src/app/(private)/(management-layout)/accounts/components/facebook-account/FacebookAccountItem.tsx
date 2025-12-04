"use client"

import { Account } from "@/features/account/types"
import { formatDate } from "@/lib/server"
import {
  LuClock as Clock,
  LuLogOut as LogOut,
  LuMail as Mail,
} from "react-icons/lu"
import Image from "next/image"
import { memo, useMemo, useState } from "react"
import type { MouseEvent } from "react"
import { getFacebookPictureUrlWithToken } from "@/lib/server/getFacebookPublic"
import { logoutAccount } from "@/features/account/services/account-service"
import { useQueryClient } from "@tanstack/react-query"
import { showToast } from "@/components/common/ToastMessage"
import { ACCOUNTS_KEY } from "@/lib/constants"

type FacebookAccountItemProps = {
  account: Account
  onView?: (account: Account) => void
}
const FacebookAccountItem = memo(({ account, onView }: FacebookAccountItemProps) => {
  const [imageError, setImageError] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const queryClient = useQueryClient()

  const avatarUrl = useMemo(() => {
    if (imageError) {
      return "/images/default-avatar-page.webp"
    }

    if (account.accountUsers[0]?.accessToken) {
      return getFacebookPictureUrlWithToken(
        account.providerAccountId,
        account.accountUsers[0].accessToken,
      )
    }

    return "/images/default-avatar-page.webp"
  }, [account.accountUsers, account.providerAccountId, imageError])

  const handleLogout = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation() // Prevent triggering onView when clicking logout button

    if (!confirm(`Bạn có chắc chắn muốn đăng xuất tài khoản "${account.providerAccountName}"?`)) {
      return
    }

    try {
      setIsLoggingOut(true)
      await logoutAccount(account.id)
      showToast({
        status: "success",
        title: "Đăng xuất tài khoản thành công",
      })

      // Invalidate queries để refresh danh sách accounts
      await queryClient.invalidateQueries({ queryKey: [ACCOUNTS_KEY] })
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Đăng xuất thất bại",
        content: error?.message || "Vui lòng thử lại.",
      })
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <div
      key={account.id}
      className="h-[156px] relative bg-white rounded-md border border-line cursor-pointer hover:border-primary hover:-translate-y-0.5 transition-all duration-200"
      onClick={() => onView?.(account)}
    >
      <div className="relative z-1 flex-1 p-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex gap-2.5 flex-1 min-w-0">
            <div className="flex-shrink-0">
              <Image
                src={avatarUrl}
                alt="User avatar"
                width={44}
                height={44}
                className="min-w-[44px] max-w-[44px] min-h-[44px] max-h-[44px] rounded border border-line"
                onError={() => setImageError(true)}
              />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="mb-0.5 text-[0.95rem] font-semibold text-slate-800 truncate">
                {account.providerAccountName}
              </h3>
              <p className="text-[0.75rem] font-medium text-gray-500 truncate">
                ID: {account.providerAccountId}
              </p>
            </div>
          </div>
          <div className="flex items-center" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="outline-none group relative flex-shrink-0 px-2.5 py-1.5 text-xs font-semibold text-white bg-gradient-to-r from-red-600 to-rose-600 rounded shadow-sm hover:shadow hover:from-red-00 hover:to-rose-600 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-red-500 disabled:hover:to-rose-600 transition-all duration-200"
              title="Đăng xuất"
            >
              <span className="flex items-center gap-1.5">
                <LogOut
                  className="w-4 h-4"
                  size={16}
                />
                {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
              </span>
            </button>
          </div>
        </div>

        {account.providerAccountEmail && (
          <p className="mt-3 text-[0.775rem] font-medium leading-none text-gray-500 flex items-center gap-1.5 truncate">
            <Mail size={14} className="flex-shrink-0" />
            <span className="truncate">{account.providerAccountEmail}</span>
          </p>
        )}

        {account.updatedAt && (
          <p className="mt-3 text-[0.775rem] font-medium leading-none text-gray-500 flex items-center gap-1.5">
            <Clock size={14} className="flex-shrink-0" />
            Cập nhật lần cuối {formatDate(account.updatedAt)}
          </p>
        )}

        {account.accountUsers[0]?.expiresAt && (
          <p className="mt-3 text-[0.775rem] font-medium leading-none text-red-700 flex items-center gap-1.5">
            <Clock size={14} className="flex-shrink-0" />
            Hết hạn lúc {formatDate(account.accountUsers[0]?.expiresAt)}
          </p>
        )}
      </div>
    </div>
  )
})

FacebookAccountItem.displayName = "FacebookAccountItem"

export default FacebookAccountItem
