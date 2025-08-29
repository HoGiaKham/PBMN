"use client"

import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import LoadingButton from "@/components/common/button/LoadingButton"
import SidePanel from "@/components/common/modal/SidePanel"
import { Account } from "@/features/account/types"
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { formatDate } from "@/lib/server"
import { CircleFadingPlus, HandCoins, History, X } from "lucide-react"
import { useCallback, useMemo, useRef, useState } from "react"
import { FacebookLoginButton } from "../../../../../../components/common/button/FacebookLoginButton"
import FacebookAdChannelList from "../facebook-ad-channel/FacebookAdChannelList"
import FacebookChannelList from "../facebook-channel/FacebookChannelList"
import FacebookAccountItem from "./FacebookAccountItem"

export default function FacebookAccountModal() {
  const { data, refetch, isFetching } = useAccountsQuery()
  const visibleLoading = useDelayedLoading(isFetching, 1200)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined)

  // Timings giống snippet
  const PANEL_MS = 700
  const OVERLAY_MS = 500
  const clearTimerRef = useRef<number | null>(null)

  const handleOpen = useCallback((account: Account) => {
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current)
      clearTimerRef.current = null
    }
    setSelectedAccount(account)
    setIsModalOpen(true)
  }, [])

  const handleClose = useCallback(() => {
    // đóng ngay, nhưng chỉ reset account SAU khi panel trượt xong để tránh giật UI
    setIsModalOpen(false)
    clearTimerRef.current = window.setTimeout(() => {
      setSelectedAccount(undefined)
      clearTimerRef.current = null
    }, PANEL_MS)
  }, [PANEL_MS])

  const actions = useMemo(() => {
    return [
      {
        id: "close",
        ariaLabel: "Close",
        tooltip: "Close",
        icon: <X size={20} />,
        onClick: ({ close }: { close: () => void }) => {
          close()
          return true
        },
      },
      {
        id: "adaccounts",
        ariaLabel: "Ad Accounts",
        tooltip: "Ad Accounts",
        icon: <HandCoins size={20} />,
        render: () => <AdAccountsPanel account={selectedAccount} />,
      },
      {
        id: "pages",
        ariaLabel: "Pages",
        tooltip: "Pages",
        icon: <CircleFadingPlus size={20} />,
        render: () => <PagesPanel account={selectedAccount} />,
      },
      {
        id: "history",
        ariaLabel: "History",
        tooltip: "History",
        icon: <History size={20} />,
        render: () => <HistoryPanel />,
      },
    ]
  }, [selectedAccount])

  return (
    <div className="w-full">
      {/* Header actions */}
      <div className="mb-4">
        <div className="h-full w-full flex items-center gap-6">
          <FacebookLoginButton />
          <p className="w-[4px] h-[30px] rounded-full border border-line bg-gray-200"></p>
          <LoadingButton type="button" variant="secondary" onClick={() => refetch()}>
            Tải lại
          </LoadingButton>
        </div>
      </div>

      {/* Grid accounts */}
      <div className="relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4 gap-4">
          {data?.map((item) => (
            <FacebookAccountItem key={item.id} account={item} onView={handleOpen} />
          ))}
        </div>
      </div>

      {/* SidePanel thay cho modal tự viết */}
      <SidePanel
        isOpen={isModalOpen && !!selectedAccount}
        onClose={handleClose}
        width="calc(100vw - 250px)"
        sidebarOnRight
        initialActionId="adaccounts"
        actions={actions}
        panelDurationMs={PANEL_MS}
        overlayDurationMs={OVERLAY_MS}
      />
    </div>
  )
}

function AdAccountsPanel({ account }: { account?: Account }) {
  return (
    <div className="w-full">
      <div className="py-4 px-6 border-b border-line flex items-center justify-start gap-10">
        <h3 className="font-semibold text-lg">Thông tin tài khoản</h3>
      </div>

      <div className="px-6 pt-3 pb-4 border-b border-line grid grid-cols-2 mb-4">
        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">Loại tài khoản</p>
          {account?.provider && (
            <p className="mt-1 flex items-center justify-center max-w-max font-bold rounded-full capitalize text-sm bg-primary-bg text-primary px-3 py-1">
              {account.provider}
            </p>
          )}
        </div>

        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">ID Tài khoản</p>
          <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
            {account?.providerAccountId}
          </p>
        </div>

        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">Email</p>
          <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
            {account?.providerAccountEmail}
          </p>
        </div>

        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">Tên tài khoản</p>
          <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
            {account?.providerAccountName}
          </p>
        </div>

        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">Cập nhật lần cuối</p>
          <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
            {formatDate(account?.updatedAt || "")}
          </p>
        </div>

        <div className="py-2">
          <p className="font-medium text-[0.875rem] text-gray-500">Ngày hết hạn</p>
          <p className="min-h-[28px] font-semibold text-gray-700 pt-1 text-[1rem]">
            {formatDate(account?.accountUsers?.[0]?.expiresAt || "")}
          </p>
        </div>
      </div>

      <div className="px-6">
        <FacebookAdChannelList account={account} />
      </div>
    </div>
  )
}

function PagesPanel({ account }: { account?: Account }) {
  return (
    <div className="px-6 py-4">
      <FacebookChannelList account={account} />
    </div>
  )
}
function HistoryPanel() {
  return <div className="p-6 text-sm text-gray-600">Lịch sử thao tác sẽ được hiển thị ở đây.</div>
}
