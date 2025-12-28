"use client"

import SearchInput from "@/components/common/form/SearchInput"
import SidePanel from "@/components/common/modal/SidePanel"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import type { Account } from "@/features/account/types"
import { useAccountsQuery } from "@/hooks/queries/useAccountsQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import {
  LuCircleFadingPlus as CircleFadingPlus,
  LuHandCoins as HandCoins,
  LuHistory as History,
  LuX as X,
} from "react-icons/lu"
import Image from "next/image"
import { useCallback, useMemo, useRef, useState } from "react"
import FacebookAccountItem from "./FacebookAccountItem"
import AdAccountsPanel from "../facebook-ad-channel/FacebookAdChannelPanel"
import PagesPanel from "../facebook-channel/FacebookChannelPanel"
import SyncHistoryList from "../sync-history/SyncHistoryList"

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
        render: () => <SyncHistoryList account={selectedAccount} />,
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
        <div className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 3xl:grid-cols-5 gap-3">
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
