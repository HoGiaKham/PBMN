"use client"

import Button from "@/components/common/button/Button"
import InfiniteFooter from "@/components/common/InfiniteFooter"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { showToast } from "@/components/common/ToastMessage"
import { Account } from "@/features/account/types"
import { AdChannel } from "@/features/channel/types"
import { connectFacebookAdAccounts } from "@/features/facebook/services/facebook-service"
import { FacebookAdAccountWithStatus } from "@/features/facebook/types"
import { useFacebookAdAccountsInfiniteQuery } from "@/hooks/queries/infinite/useFacebookAdAccountQuery"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FacebookAdChannelItem from "./FacebookAdChannelItem"
import FacebookAdChannelSettings from "./FacebookAdChannelSettings"
import SearchInput from "@/components/common/form/SearchInput"

export const AD_ACCOUNT_TASK_INFO: Record<string, { label: string; color: string }> = {
  MANAGE: { label: "Quản lý tài khoản quảng cáo", color: "bg-blue-100 text-blue-800" },
  ADVERTISE: { label: "Chạy quảng cáo", color: "bg-green-100 text-green-800" },
  ANALYZE: { label: "Phân tích hiệu quả", color: "bg-pink-100 text-pink-800" },
  DRAFT: { label: "Tạo nháp", color: "bg-yellow-100 text-yellow-800" },
}

type Props = { account?: Account }

export default function FacebookAdChannelList({ account }: Props) {
  const accountId = account?.id
  const accessToken = account?.accountUsers?.[0]?.accessToken

  const { data, refetch, hasNextPage, fetchNextPage, isFetchingNextPage, isLoading } =
    useFacebookAdAccountsInfiniteQuery({
      internalAccountId: accountId,
      accessToken,
      limit: 40,
    })

  const [openModalWorkflow, setOpenModalWorkflow] = useState<boolean>(false)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)
  const [adAccounts, setAdAccounts] = useState<FacebookAdAccountWithStatus[]>([])
  const [saving, setSaving] = useState(false)
  const [baselineTick, setBaselineTick] = useState(0)

  // Track search query
  const [searchQuery, setSearchQuery] = useState("")
  
  // Filter ad accounts based on search query
  const filteredAdAccounts = useMemo(() => {
    if (!searchQuery.trim()) return adAccounts

    const query = searchQuery.toLowerCase()
    return adAccounts.filter(
      (account) =>
        account.name?.toLowerCase().includes(query) ||
        account.id?.toLowerCase().includes(query) ||
        account.business?.name?.toLowerCase().includes(query),
    )
  }, [adAccounts, searchQuery])
  
  const overridesRef = useRef<Map<string, { next: boolean; baseline: boolean }>>(new Map())
  const [changeCount, setChangeCount] = useState(0)

  // merge react-query data vào state
  useEffect(() => {
    const flat: FacebookAdAccountWithStatus[] = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setAdAccounts(flat)
  }, [data?.pages])

  const handleDesiredChange = useCallback((id: string, next: boolean, baseline: boolean) => {
    const map = overridesRef.current

    if (next === baseline) {
      if (map.has(id)) {
        map.delete(id)
        setChangeCount(map.size)
      }
    } else {
      map.set(id, { next, baseline })
      setChangeCount(map.size)
    }
  }, [])

  const handleOpenModalWorkflow = useCallback((adChannel: AdChannel) => {
    setSelectedAdChannel(adChannel)
    setOpenModalWorkflow(true)
  }, [])

  const handleApplyChanges = async () => {
    if (!accountId || overridesRef.current.size === 0) {
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Không có thay đổi nào cần áp dụng.",
      })
      return
    }

    const entries = Array.from(overridesRef.current.entries())
    const payload: FacebookAdAccountWithStatus[] = entries.map(([id, v]) => {
      const original = filteredAdAccounts.find((a) => a.id === id)
      return {
        ...(original ?? ({ id } as FacebookAdAccountWithStatus)),
        isConnected: v.next,
        initialConnected: v.baseline,
      }
    })

    const toConnect = entries.filter(([, v]) => v.next && !v.baseline).length
    const toDisconnect = entries.filter(([, v]) => !v.next && v.baseline).length

    try {
      setSaving(true)
      const res = await connectFacebookAdAccounts(accountId, payload)
      if (!res?.success) throw new Error(res?.message || "Kết nối thất bại")

      showToast({
        status: "success",
        title: "Cập nhật kết nối tài khoản quảng cáo",
        content: `Đã đồng bộ: ${toConnect} kết nối${toDisconnect ? `, ${toDisconnect} ngắt` : ""}.`,
      })

      overridesRef.current.clear()
      setChangeCount(0)
      setBaselineTick((t) => t + 1)
      refetch()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Cập nhật kết nối tài khoản quảng cáo",
        content: `Có lỗi khi áp dụng: ${error?.message || ""}`,
      })
    } finally {
      setSaving(false)
    }
  }

  // infinite scroll
  const containerRef = useRef<HTMLDivElement | null>(null)
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    if (!fetchNextPage) return
    const el = sentinelRef.current
    if (!el) return
    const root = containerRef.current ?? undefined
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { root, rootMargin: "600px" },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <div className="w-full pb-20">
      {/* Header */}
      <div className="mb-2 flex gap-3 justify-between items-end">

        <div className="flex-1 max-w-md">
          <SearchInput
            placeholder="Tìm kiếm theo tên hoặc ID..."
            onChange={(value: string) => setSearchQuery(value)}
          />
        </div>
        <Button
          type="button"
          size="sm"
          onClick={handleApplyChanges}
          disabled={saving || !accountId || changeCount === 0}
        >
          {saving ? "Đang áp dụng..." : `Áp dụng thay đổi${changeCount ? ` (${changeCount})` : ""}`}
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-hidden border border-line rounded">
        <div className="max-h-[700px] custom-scrollbar overflow-scroll relative">
          <TableLoadingOverlay show={isLoading || saving} text="Đang tải dữ liệu" />
          <table className="w-full min-w-[1000px] text-[0.85rem] text-slate-700 border-separate border-spacing-0">
            <thead className="bg-slate-100 text-left sticky top-0 z-10">
              <tr>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line text-center min-w-max"
                ></th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[100px] max-w-max"
                >
                  Hành động
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[500px]"
                >
                  Tài khoản
                </th>
                <th rowSpan={2} className="px-3 py-2 border-r border-b border-line min-w-[150px]">
                  Trạng thái webhook
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[150px]"
                >
                  Trạng thái
                </th>
                <th
                  scope="col"
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[220px]"
                >
                  Doanh nghiệp
                  <br /> (Business Manager)
                </th>
                <th
                  colSpan={Object.keys(AD_ACCOUNT_TASK_INFO).length}
                  className="px-3 py-2 border-r border-b border-line w-full min-w-[600px] text-center font-semibold"
                >
                  Quyền truy cập
                </th>
              </tr>
              <tr className="text-[0.85rem]">
                {Object.keys(AD_ACCOUNT_TASK_INFO).map((key) => (
                  <th key={key} className="border-r border-b border-line px-3 py-2 text-center">
                    {AD_ACCOUNT_TASK_INFO[key].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredAdAccounts.map((acc) => (
                <FacebookAdChannelItem
                  key={acc.id}
                  acc={acc}
                  onDesiredChange={handleDesiredChange}
                  baselineTick={baselineTick}
                  accountAccessToken={accessToken}
                  onOpenWorkflow={handleOpenModalWorkflow}
                />
              ))}
            </tbody>
          </table>
          <div ref={sentinelRef} className="h-1 w-full pointer-events-none" />
        </div>

        <InfiniteFooter
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          canFetchNextPage={!!fetchNextPage}
          total={filteredAdAccounts.length}
        />
      </div>

      <FacebookAdChannelSettings
        adChannel={selectedAdChannel || undefined}
        accessToken={accessToken}
        isOpen={openModalWorkflow}
        onClose={() => {
          setSelectedAdChannel(null)
          setOpenModalWorkflow(false)
        }}
      />
    </div>
  )
}
