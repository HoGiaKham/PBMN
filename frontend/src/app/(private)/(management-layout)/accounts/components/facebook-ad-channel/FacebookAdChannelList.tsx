"use client"

import InfiniteFooter from "@/components/common/InfiniteFooter"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { showToast } from "@/components/common/ToastMessage"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { Account } from "@/features/account/types"
import { AccountAdChannelRole, AdChannel } from "@/features/channel/types"
import {
  connectFacebookAdAccounts,
} from "@/features/facebook/services/facebook-service"
import { updateAccountAdChannelRoles } from "@/features/channel/services/ad-channel-service"
import { FacebookAdAccountWithStatus } from "@/features/facebook/types"
import { useFacebookAdAccountsInfiniteQuery } from "@/hooks/queries/infinite/useFacebookAdAccountQuery"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FacebookAdChannelItem from "./FacebookAdChannelItem"
import FacebookAdChannelSettings from "./FacebookAdChannelSettings"
import SearchInput from "@/components/common/form/SearchInput"
import ConnectionActionButtons from "../ConnectionActionButtons"
import { LuDollarSign, LuLoader } from "react-icons/lu"
import FacebookAdChannelSkeletonRows from "./FacebookAdChannelSkeletonRows"

export const AD_ACCOUNT_TASK_INFO: Record<string, { label: string; color: string }> = {
  MANAGE: { label: "Quản lý tài khoản", color: "bg-blue-100 text-blue-800" },
  ADVERTISE: { label: "Chạy quảng cáo", color: "bg-green-100 text-green-800" },
  ANALYZE: { label: "Phân tích hiệu quả", color: "bg-pink-100 text-pink-800" },
  DRAFT: { label: "Tạo nháp", color: "bg-yellow-100 text-yellow-800" },
}

type Props = { account?: Account }

export default function FacebookAdChannelList({ account }: Props) {
  const accountId = account?.id
  const accessToken = account?.accountUsers?.[0]?.accessToken

  const {
    data,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isLoading,
    isFetching,
  } = useFacebookAdAccountsInfiniteQuery({
    internalAccountId: accountId,
    accessToken,
    limit: 50,
  })

  const [openModalWorkflow, setOpenModalWorkflow] = useState<boolean>(false)
  const [selectedAdChannel, setSelectedAdChannel] = useState<AdChannel | null>(null)
  const [adAccounts, setAdAccounts] = useState<FacebookAdAccountWithStatus[]>([])
  const [saving, setSaving] = useState(false)
  const [pendingChanges, setPendingChanges] = useState<Map<string, boolean>>(new Map())
  const [costPendingChanges, setCostPendingChanges] = useState<Map<number, boolean>>(new Map())
  const [costApplying, setCostApplying] = useState(false)
  const [applyingAllCosts, setApplyingAllCosts] = useState(false)

  // Delay loading để hiển thị skeleton
  // isFetching bao gồm cả isLoading và isRefetching
  // Hiển thị skeleton khi: đang load lần đầu HOẶC đang fetch và chưa có data
  const isLoadingState = isLoading || (isFetching && (!data?.pages || data.pages.length === 0))
  const visibleLoading = useDelayedLoading(isLoadingState, 300)
  // Track search query
  const [searchQuery, setSearchQuery] = useState("")

  // Track số lượng pages đã được xử lý để chỉ append ad account mới
  const processedPagesCountRef = useRef<number>(0)
  // Track data reference để detect khi data thay đổi (không chỉ length)
  const dataPagesRef = useRef<any[]>([])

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

  // Append ad account mới vào state thay vì flatMap lại toàn bộ
  useEffect(() => {
    if (!data?.pages || data.pages.length === 0) {
      setAdAccounts([])
      processedPagesCountRef.current = 0
      dataPagesRef.current = []
      setCostPendingChanges(new Map())
      return
    }

    // Check xem data có thay đổi về mặt reference không (data mới từ API)
    const hasDataChanged = data.pages !== dataPagesRef.current

    // Reset và rebuild từ đầu nếu data reference thay đổi (data mới từ API)
    // Hoặc nếu số lượng pages giảm (ví dụ: filter thay đổi)
    if (hasDataChanged || data.pages.length < processedPagesCountRef.current) {
      // Reset và rebuild từ đầu để đảm bảo sync với API
      setAdAccounts([])
      processedPagesCountRef.current = 0
      dataPagesRef.current = data.pages
      setCostPendingChanges(new Map())
    }

    // Chỉ xử lý pages mới chưa được xử lý
    const newPages = data.pages.slice(processedPagesCountRef.current)
    if (newPages.length > 0) {
      const newItems: FacebookAdAccountWithStatus[] = newPages.flatMap((p) => p.data ?? [])
      setAdAccounts((prevAccounts) => {
        // Append vào cuối, tránh duplicate bằng cách check accountId
        const existingIds = new Set(prevAccounts.map((a) => a.id))
        const uniqueNewItems = newItems.filter((item) => !existingIds.has(item.id))

        return [...prevAccounts, ...uniqueNewItems]
      })
      processedPagesCountRef.current = data.pages.length
    }

    // Update ref để track lần sau
    dataPagesRef.current = data.pages
  }, [data?.pages])

  const handleOpenModalWorkflow = useCallback((adChannel: AdChannel) => {
    setSelectedAdChannel(adChannel)
    setOpenModalWorkflow(true)
  }, [])

  const hasCostSelectableItems = useMemo(
    () => filteredAdAccounts.some((accountItem) => accountItem.adChannel && accountItem.initialConnected),
    [filteredAdAccounts],
  )

  const costPendingCount = costPendingChanges.size

  // Handle toggle - update ngay lập tức
  const handleToggle = useCallback(
    (adAccountId: string) => {
      setPendingChanges((prev) => {
        const newMap = new Map(prev)
        const account = filteredAdAccounts.find((a) => a.id === adAccountId)
        const currentValue = account?.isConnected ?? false
        const pendingValue = prev.get(adAccountId)

        // Nếu chưa có pending change, toggle từ current value
        // Nếu đã có pending change, toggle từ pending value
        const currentState = pendingValue !== undefined ? pendingValue : currentValue
        const newState = !currentState

        // Nếu newState === originalValue thì xóa khỏi Map (không có change)
        if (newState === currentValue) {
          newMap.delete(adAccountId)
        } else {
          newMap.set(adAccountId, newState)
        }

        return newMap
      })
    },
    [filteredAdAccounts],
  )

  const handleConnectAll = useCallback(() => {
    setPendingChanges((prev) => {
      const newMap = new Map(prev)

      // Tìm tất cả ad accounts chưa kết nối
      const disconnectedAccounts = filteredAdAccounts.filter((account) => {
        const currentValue = account.isConnected ?? false
        const pendingValue = prev.get(account.id)
        const effectiveValue = pendingValue !== undefined ? pendingValue : currentValue
        return !effectiveValue
      })

      // Đánh dấu tất cả là kết nối
      disconnectedAccounts.forEach((account) => {
        const originalValue = account.isConnected ?? false
        // Nếu originalValue đã là true, xóa khỏi map (không change)
        if (originalValue === true) {
          newMap.delete(account.id)
        } else {
          newMap.set(account.id, true)
        }
      })

      return newMap
    })
  }, [filteredAdAccounts])

  const handleDisconnectAll = useCallback(() => {
    setPendingChanges((prev) => {
      const newMap = new Map(prev)

      // Tìm tất cả ad accounts đã kết nối
      const connectedAccounts = filteredAdAccounts.filter((account) => {
        const currentValue = account.isConnected ?? false
        const pendingValue = prev.get(account.id)
        const effectiveValue = pendingValue !== undefined ? pendingValue : currentValue
        return effectiveValue
      })

      // Đánh dấu tất cả là ngắt kết nối
      connectedAccounts.forEach((account) => {
        const originalValue = account.isConnected ?? false
        // Nếu originalValue đã là false, xóa khỏi map (không change)
        if (originalValue === false) {
          newMap.delete(account.id)
        } else {
          newMap.set(account.id, false)
        }
      })

      return newMap
    })
  }, [filteredAdAccounts])

  const handleCostSelectionChange = (
    accountAdChannelId: number,
    selected: boolean,
    original: boolean,
  ) => {
    setCostPendingChanges((prev) => {
      const next = new Map(prev)
      if (selected === original) {
        next.delete(accountAdChannelId)
      } else {
        next.set(accountAdChannelId, selected)
      }
      return next
    })
  }

  const handleApplyChanges = async () => {
    if (!accountId || pendingChanges.size === 0) {
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Không có thay đổi nào cần áp dụng.",
      })
      return
    }

    const BATCH_SIZE = 20
    const allEntries = Array.from(pendingChanges.entries())
    const totalChanges = allEntries.length

    // Count connect vs disconnect
    const toConnect = allEntries.filter(([, isConnected]) => isConnected).length
    const toDisconnect = allEntries.filter(([, isConnected]) => !isConnected).length

    try {
      setSaving(true)

      // Save pending changes before processing to avoid stale closure
      const changesToApply = new Map(pendingChanges)

      // Process in batches of 20
      let successCount = 0
      let failedCount = 0

      for (let i = 0; i < allEntries.length; i += BATCH_SIZE) {
        const batch = allEntries.slice(i, i + BATCH_SIZE)

        const payload: FacebookAdAccountWithStatus[] = batch.map(([id, isConnected]) => {
          const original = filteredAdAccounts.find((a) => a.id === id)
          return {
            ...(original ?? ({ id } as FacebookAdAccountWithStatus)),
            isConnected,
            initialConnected: original?.isConnected ?? false,
          }
        })

        try {
          const res = await connectFacebookAdAccounts(accountId, payload)
          if (!res?.success) throw new Error(res?.message || "Kết nối thất bại")

          successCount += batch.length
        } catch (error: any) {
          failedCount += batch.length
          console.error(`Batch ${i / BATCH_SIZE + 1} failed:`, error)
        }
      }

      // Update adAccounts state với isConnected mới sau khi tất cả batches hoàn thành
      setAdAccounts((prevAccounts) =>
        prevAccounts.map((account) => {
          const newValue = changesToApply.get(account.id)
          if (newValue !== undefined) {
            return {
              ...account,
              isConnected: newValue,
              initialConnected: newValue,
            }
          }
          return account
        }),
      )

      // Clear all pending changes
      setPendingChanges(new Map())

      if (failedCount > 0) {
        showToast({
          status: "default",
          title: "Cập nhật kết nối tài khoản quảng cáo",
          content: `Đã áp dụng ${successCount}/${totalChanges} thay đổi. ${failedCount} thất bại.`,
        })
      } else {
        showToast({
          status: "success",
          title: "Cập nhật kết nối tài khoản quảng cáo",
          content: `Đã đồng bộ ${totalChanges} thay đổi: ${toConnect} kết nối${toDisconnect ? `, ${toDisconnect} ngắt` : ""}.`,
        })
      }

      refetch()
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Cập nhật kết nối tài khoản quảng cáo",
        content: `Có lỗi khi áp dụng thay đổi. ${error?.message || ""}`,
      })
    } finally {
      setSaving(false)
    }
  }

  const handleApplyCost = useCallback(async () => {
    if (costPendingChanges.size === 0) {
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Chưa chọn tài khoản quảng cáo nào để áp dụng chi phí.",
      })
      return
    }

    const entries = Array.from(costPendingChanges.entries())

    if (entries.length === 0) {
      showToast({
        status: "failed",
        title: "Không thể áp dụng",
        content: "Không tìm thấy kênh quảng cáo hợp lệ để áp dụng chi phí.",
      })
      return
    }

    const assignIds: number[] = []
    const removeIds: number[] = []

    for (const [accountAdChannelId, selected] of entries) {
      const account = adAccounts.find(
        (item) => item.adChannel?.accountAdChannelId === accountAdChannelId,
      )
      if (!account || !account.adChannel) {
        continue
      }
      const original = account.adChannel.roles?.includes(AccountAdChannelRole.COST_OWNER) ?? false
      if (selected === original) {
        continue
      }
      if (selected) {
        assignIds.push(accountAdChannelId)
      } else {
        removeIds.push(accountAdChannelId)
      }
    }

    if (assignIds.length === 0 && removeIds.length === 0) {
      setCostPendingChanges(new Map())
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Chưa có cập nhật chi phí nào được chọn.",
      })
      return
    }

    const MAX_BATCH = 50

    const processInBatches = async (ids: number[], assign: boolean) => {
      let updated = 0
      for (let i = 0; i < ids.length; i += MAX_BATCH) {
        const chunk = ids.slice(i, i + MAX_BATCH)
        if (chunk.length === 0) continue
        const result = await updateAccountAdChannelRoles({
          accountAdChannelIds: chunk,
          role: AccountAdChannelRole.COST_OWNER,
          assign,
        })
        updated += result?.updated ?? chunk.length
      }
      return updated
    }

    try {
      setCostApplying(true)
      let updatedCount = 0

      if (assignIds.length > 0) {
        updatedCount += await processInBatches(assignIds, true)
      }

      if (removeIds.length > 0) {
        updatedCount += await processInBatches(removeIds, false)
      }

      const changesMap = new Map(entries)

      setAdAccounts((prev) =>
        prev.map((item) => {
          const accountAdChannelId = item.adChannel?.accountAdChannelId
          if (!accountAdChannelId || !changesMap.has(accountAdChannelId) || !item.adChannel) {
            return item
          }

          const shouldAssign = changesMap.get(accountAdChannelId) as boolean
          const roleSet = new Set(item.adChannel.roles ?? [])

          if (shouldAssign) {
            roleSet.add(AccountAdChannelRole.COST_OWNER)
          } else {
            roleSet.delete(AccountAdChannelRole.COST_OWNER)
          }

          const updatedRoles = Array.from(roleSet)

          return {
            ...item,
            adChannel: {
              ...item.adChannel,
              roles: updatedRoles.length > 0 ? updatedRoles : undefined,
            },
          }
        }),
      )

      setCostPendingChanges(new Map())

      const totalChanges = entries.length
      const assignedCount = assignIds.length
      const removedCount = removeIds.length

      showToast({
        status: updatedCount === totalChanges ? "success" : "default",
        title: "Áp dụng chi phí",
        content:
          updatedCount === totalChanges
            ? `Đã cập nhật chi phí cho ${assignedCount} kênh và gỡ khỏi ${removedCount} kênh.`
            : `Đã cập nhật ${updatedCount}/${totalChanges} kênh.`,
      })

      await refetch()
    } catch (error: any) {
      const message = error instanceof Error ? error.message : ""
      showToast({
        status: "failed",
        title: "Áp dụng chi phí thất bại",
        content: message ? `Có lỗi xảy ra: ${message}` : "Vui lòng thử lại sau.",
      })
    } finally {
      setCostApplying(false)
    }
  }, [adAccounts, costPendingChanges, refetch])

  const handleApplyCostAllConnected = useCallback(async () => {
    const connectedAccountChannelIds = Array.from(
      new Set(
        adAccounts
          .filter((account) => account.initialConnected && account.adChannel?.accountAdChannelId)
          .map((account) => account.adChannel!.accountAdChannelId!)
          .filter((id): id is number => typeof id === "number"),
      ),
    )

    if (connectedAccountChannelIds.length === 0) {
      showToast({
        status: "failed",
        title: "Không có kênh hợp lệ",
        content: "Không tìm thấy tài khoản quảng cáo đã kết nối để áp dụng chi phí.",
      })
      return
    }

    try {
      setApplyingAllCosts(true)

      await updateAccountAdChannelRoles({
        accountAdChannelIds: connectedAccountChannelIds,
        role: AccountAdChannelRole.COST_OWNER,
        assign: true,
      })

      setAdAccounts((prev) =>
        prev.map((item) => {
          const adChannel = item.adChannel
          const accountAdChannelId = adChannel?.accountAdChannelId

          if (!adChannel || accountAdChannelId === undefined) {
            return item
          }

          if (!connectedAccountChannelIds.includes(accountAdChannelId)) {
            return item
          }

          const roleSet = new Set(adChannel.roles ?? [])
          roleSet.add(AccountAdChannelRole.COST_OWNER)
          const updatedRoles = Array.from(roleSet)

          return {
            ...item,
            adChannel: {
              ...adChannel,
              roles: updatedRoles,
            },
          }
        }),
      )

      setCostPendingChanges(new Map())

      showToast({
        status: "success",
        title: "Áp dụng chi phí",
        content: `Đã áp dụng chi phí cho ${connectedAccountChannelIds.length} tài khoản quảng cáo đã kết nối.`,
      })

      await refetch()
    } catch (error: any) {
      const message = error instanceof Error ? error.message : ""
      showToast({
        status: "failed",
        title: "Áp dụng chi phí thất bại",
        content: message ? `Có lỗi xảy ra: ${message}` : "Vui lòng thử lại sau.",
      })
    } finally {
      setApplyingAllCosts(false)
    }
  }, [adAccounts, refetch])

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
    <div className="w-full">
      {/* Header */}
      <div className="mb-2 flex gap-3 justify-between items-end">
        <div className="flex-1 max-w-md">
          <SearchInput
            placeholder="Tìm kiếm theo tên hoặc ID..."
            onChange={(value: string) => setSearchQuery(value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <ConnectionActionButtons
            onConnectAll={handleConnectAll}
            onDisconnectAll={handleDisconnectAll}
            onApplyChanges={handleApplyChanges}
            disabled={saving || !accountId}
            hasItems={filteredAdAccounts.length > 0}
            pendingChangesCount={pendingChanges.size}
            isApplying={saving}
          />
          <button
            type="button"
            onClick={handleApplyCost}
            disabled={
              costApplying ||
              costPendingCount === 0 ||
              !hasCostSelectableItems
            }
            className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-700 rounded shadow-sm hover:shadow hover:from-purple-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-purple-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-purple-600 disabled:hover:to-indigo-700 transition-all duration-200"
          >
            <span className="flex items-center gap-1.5">
              {costApplying ? (
                <LuLoader className="w-4 h-4 animate-spin" />
              ) : (
                <LuDollarSign className="w-4 h-4" />
              )}
              {costApplying
                ? "Đang áp dụng chi phí..."
                : `Áp dụng chi phí${costPendingCount ? ` (${costPendingCount})` : ""}`}
            </span>
          </button>
          <button
            type="button"
            onClick={handleApplyCostAllConnected}
            disabled={applyingAllCosts || !hasCostSelectableItems}
            className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-emerald-600 to-teal-600 rounded shadow-sm hover:shadow hover:from-emerald-700 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-emerald-600 disabled:hover:to-teal-600 transition-all duration-200"
          >
            <span className="flex items-center gap-1.5">
              {applyingAllCosts ? (
                <LuLoader className="w-4 h-4 animate-spin" />
              ) : (
                <LuDollarSign className="w-4 h-4" />
              )}
              {applyingAllCosts ? "Đang áp dụng tất cả..." : "Áp dụng chi phí tất cả"}
            </span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden border border-line rounded">
        <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-[82vh] relative">
          <TableLoadingOverlay show={saving} text="Đang tải dữ liệu" />
          {!visibleLoading && !saving && filteredAdAccounts.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center z-30 bg-white/90">
              <div className="text-center text-slate-500">
                <p className="text-sm font-medium">Không có dữ liệu</p>
                <p className="text-xs mt-1">Không tìm thấy tài khoản quảng cáo nào</p>
              </div>
            </div>
          )}
          <table
            className="w-full text-[0.825rem] border-separate border-spacing-0"
            style={{ minWidth: 1200 }}
          >
            <thead className="bg-slate-100 text-left sticky top-0 z-10">
              <tr>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line text-center max-w-[80px] min-w-[80px]"
                />
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[180px] max-w-[180px] w-[180px]"
                >
                  Hành động
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[480px] max-w-[480px] w-[480px]"
                >
                  Tài khoản
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line text-center max-w-[120px] min-w-[120px]"
                >
                  Chi phí
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[120px] text-center"
                >
                  Webhook
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[140px] text-center"
                >
                  Trạng thái
                </th>
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[220px]">
                  Doanh nghiệp <br /> (Business Manager)
                </th>
                <th
                  colSpan={Object.keys(AD_ACCOUNT_TASK_INFO).length}
                  className="px-4 py-2.5 border-r border-b border-line text-center"
                >
                  Quyền truy cập
                </th>
              </tr>
              <tr>
                {Object.keys(AD_ACCOUNT_TASK_INFO).map((key) => (
                  <th
                    key={key}
                    className="border-r border-b border-line px-6 py-2 text-center whitespace-nowrap"
                  >
                    {AD_ACCOUNT_TASK_INFO[key].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleLoading && filteredAdAccounts.length === 0 ? (
                <FacebookAdChannelSkeletonRows
                  taskKeys={Object.keys(AD_ACCOUNT_TASK_INFO)}
                />
              ) : (
                filteredAdAccounts.map((acc) => {
                  const accountAdChannelId = acc.adChannel?.accountAdChannelId
                  const originalCostApplied =
                    acc.adChannel?.roles?.includes(AccountAdChannelRole.COST_OWNER) ?? false
                  const pendingCostValue =
                    accountAdChannelId !== undefined
                      ? costPendingChanges.get(accountAdChannelId)
                      : undefined
                  const costSelected =
                    accountAdChannelId !== undefined
                      ? pendingCostValue ?? originalCostApplied
                      : false
                  const costHasChanges =
                    accountAdChannelId !== undefined && pendingCostValue !== undefined
                  const costSelectionEnabled = Boolean(
                    accountAdChannelId !== undefined && acc.initialConnected,
                  )

                  return (
                    <FacebookAdChannelItem
                      key={acc.id}
                      acc={acc}
                      pendingChange={pendingChanges.get(acc.id)}
                      onToggle={handleToggle}
                      accountAccessToken={accessToken}
                      onOpenWorkflow={handleOpenModalWorkflow}
                      costSelectionEnabled={costSelectionEnabled}
                      costSelected={costSelected}
                      costHasChanges={costHasChanges}
                      onCostSelectionChange={
                        costSelectionEnabled && accountAdChannelId !== undefined
                          ? (next) =>
                              handleCostSelectionChange(
                                accountAdChannelId,
                                next,
                                originalCostApplied,
                              )
                          : undefined
                      }
                    />
                  )
                })
              )}
            </tbody>
          </table>

          <div ref={sentinelRef} className="h-1 w-full pointer-events-none" aria-hidden="true" />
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
