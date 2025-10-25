"use client"

import SearchInput from "@/components/common/form/SearchInput"
import SidePanel from "@/components/common/modal/SidePanel"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { Account } from "@/features/account/types"
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { formatDate } from "@/lib/server"
import {
  LuCircleFadingPlus as CircleFadingPlus,
  LuHandCoins as HandCoins,
  LuHistory as History,
  LuX as X,
} from "react-icons/lu"
import Image from "next/image"
import { useCallback, useMemo, useRef, useState } from "react"
import FacebookAdChannelList from "../facebook-ad-channel/FacebookAdChannelList"
import FacebookChannelList from "../facebook-channel/FacebookChannelList"
import FacebookAccountItem from "./FacebookAccountItem"

export default function FacebookAccountContainer() {
  const { data, isFetching } = useAccountsQuery()
  const visibleLoading = useDelayedLoading(isFetching, 1200)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedAccount, setSelectedAccount] = useState<Account | undefined>(undefined)
  const [searchQuery, setSearchQuery] = useState("")

  // Timings giống snippet
  const PANEL_MS = 700
  const OVERLAY_MS = 500
  const clearTimerRef = useRef<number | null>(null)

  // Filter data theo search query
  const filteredData = useMemo(() => {
    if (!data) return []
    if (!searchQuery.trim()) return data

    const query = searchQuery.toLowerCase()
    return data.filter((account) => {
      return (
        account.providerAccountName?.toLowerCase().includes(query) ||
        account.providerAccountEmail?.toLowerCase().includes(query) ||
        account.providerAccountId?.toLowerCase().includes(query)
      )
    })
  }, [data, searchQuery])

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
        <div className="h-full w-full flex items-center justify-between gap-6">
          <div className="flex-1 max-w-md">
            <SearchInput
              placeholder="Tìm kiếm tài khoản..."
              onChange={(value) => setSearchQuery(value)}
            />
          </div>
        </div>
      </div>

      {/* Grid accounts */}
      <div className="relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-2 2xl:grid-cols-4 gap-3">
          {/* Login Card */}
          <FacebookLoginCard />

          {/* Account Items */}
          {filteredData?.map((item) => (
            <FacebookAccountItem key={item.id} account={item} onView={handleOpen} />
          ))}
        </div>
      </div>

      <SidePanel
        isOpen={isModalOpen && !!selectedAccount}
        onClose={handleClose}
        width="2xl:w-[75vw] xl:w-[85vw] md:w-[100vw]"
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
      <div className="py-4 px-4 border-b border-line flex items-center justify-start gap-10">
        <h3 className="font-semibold text-lg">Thông tin tài khoản</h3>
      </div>

      <div className="px-4 pt-3 pb-4 border-b border-line grid grid-cols-3 mb-4 gap-4">
        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Loại tài khoản</p>
          {account?.provider && (
            <p className="flex items-center justify-center max-w-max font-bold rounded-full capitalize text-sm bg-primary-bg text-primary px-3 py-1">
              {account.provider}
            </p>
          )}
        </div>

        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">ID Tài khoản</p>
          <p className="font-semibold text-slate-700 text-[0.9rem]">{account?.providerAccountId}</p>
        </div>

        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Email</p>
          <p className="font-semibold text-slate-700 text-[0.9rem]">
            {account?.providerAccountEmail}
          </p>
        </div>

        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Tên tài khoản</p>
          <p className="font-semibold text-slate-700 text-[0.9rem]">
            {account?.providerAccountName}
          </p>
        </div>

        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">
            Cập nhật lần cuối
          </p>
          <p className="font-semibold text-slate-700 text-[0.9rem]">
            {formatDate(account?.updatedAt || "")}
          </p>
        </div>

        <div className="flex items-center leading-none">
          <p className="font-medium text-[0.8rem] text-slate-500 min-w-[150px]">Ngày hết hạn</p>
          <p className="font-semibold text-slate-700 text-[0.9rem]">
            {formatDate(account?.accountUsers?.[0]?.expiresAt || "")}
          </p>
        </div>
      </div>

      <div className="px-4">
        <FacebookAdChannelList account={account} />
      </div>
    </div>
  )
}

function PagesPanel({ account }: { account?: Account }) {
  return (
    <div className="px-4 py-4">
      <FacebookChannelList account={account} />
    </div>
  )
}
function HistoryPanel() {
  return <div className="p-6 text-sm text-gray-600">Lịch sử thao tác sẽ được hiển thị ở đây.</div>
}

function FacebookLoginCard() {
  const handleLogin = () => {
    window.location.href = "/api/auth/facebook"
  }

  return (
    <button
      onClick={handleLogin}
      className="relative overflow-hidden bg-gradient-to-br from-[#1877F2] to-[#0C63D4] rounded-md border-[#0C63D4] hover:border-[#1877F2] transition-all h-[156px] group"
    >
      <div className="relative z-10 flex flex-col items-center justify-center h-full p-6 text-white">
        <div className="w-10 h-10 mb-4 bg-white rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
          <Image src="/images/facebook.png" alt="Facebook" width={26} height={26} />
        </div>
        <h3 className="text-[0.95rem] font-bold mb-2">Thêm tài khoản Facebook</h3>
        <p className="text-[0.8rem] opacity-85 text-center">
          Kết nối tài khoản Facebook để quản lý quảng cáo
        </p>
      </div>

      {/* Decorative background */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white rounded-full -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-white rounded-full translate-y-1/2 -translate-x-1/2"></div>
      </div>
    </button>
  )
}
