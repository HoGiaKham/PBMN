"use client"

import SearchInput from "@/components/common/form/SearchInput"
import InfiniteFooter from "@/components/common/InfiniteFooter"
import { showToast } from "@/components/common/ToastMessage"
import { useSocket } from "@/context/SocketContext"
import type { Account } from "@/features/account/types"
import { updateAccountChannelRoles } from "@/features/channel/services/channel-service"
import type { FacebookPageWithStatus } from "@/features/channel/types"
import { connectFacebookPages } from "@/features/facebook/services/facebook-service"
import { useFacebookPagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookPagesQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import type {
  FacebookSyncStatusUpdate,
  FacebookWebhookStatusUpdate,
} from "@/hooks/useFacebookSyncStatus"
import { useFacebookSyncStatus } from "@/hooks/useFacebookSyncStatus"
import { AccountChannelRole } from "@/lib/shared/enums"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import ConnectionActionButtons from "../ConnectionActionButtons"
import HeaderRoleCheckbox from "../HeaderRoleCheckbox"
import FacebookChannelItem from "./FacebookChannelItem"
import PageSettingsModal from "./FacebookChannelSettingsModal"
import FacebookChannelSkeletonRows from "./FacebookChannelSkeletonRows"

export const TASK_INFO: Record<string, { label: string }> = {
  MANAGE: { label: "Quản lý trang" },
  CREATE_CONTENT: { label: "Tạo nội dung" },
  MODERATE: { label: "Kiểm duyệt" },
  ADVERTISE: { label: "Quảng cáo" },
  ANALYZE: { label: "Phân tích" },
  MESSAGING: { label: "Nhắn tin" },
}

type FacebookChannelListProps = { account?: Account }

export default function FacebookChannelList({ account }: FacebookChannelListProps) {
  const accountId = account?.id
  const accessToken = account?.accountUsers?.[0]?.accessToken ?? undefined
  const { socket } = useSocket()

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isLoading, isFetching } =
    useFacebookPagesInfiniteQuery({
      internalAccountId: accountId,
      accessToken,
      limit: 50,
    })

  const [pages, setPages] = useState<FacebookPageWithStatus[]>([])
  const [loading, setLoading] = useState(false)

  // Delay loading để hiển thị skeleton
  // isFetching bao gồm cả isLoading và isRefetching
  // Hiển thị skeleton khi: đang load lần đầu HOẶC đang fetch và chưa có data
  const isLoadingState = isLoading || (isFetching && (!data?.pages || data.pages.length === 0))
  const visibleLoading = useDelayedLoading(isLoadingState, 300)

  const [webhookModal, setWebhookModal] = useState<{
    isOpen: boolean
    channelId: string | null
    pageId: string | null
    pageName: string | null
    accessToken: string | null
  }>({ isOpen: false, channelId: null, pageId: null, pageName: null, accessToken: null })

  // Đơn giản: Map<pageId, boolean> - true = connect, false = disconnect
  const [pendingChanges, setPendingChanges] = useState<Map<string, boolean>>(new Map())

  // Ad Owner role pending changes: Map<accountChannelId, boolean>
  const [adOwnerPendingChanges, setAdOwnerPendingChanges] = useState<Map<string, boolean>>(
    new Map(),
  )
  const [adOwnerApplying, setAdOwnerApplying] = useState(false)

  // Track search query
  const [searchQuery, setSearchQuery] = useState("")

  const processedPageKeysRef = useRef<Set<string>>(new Set())

  // Sync pages state với dữ liệu từ API
  useEffect(() => {
    if (!data?.pages || data.pages.length === 0) {
      setPages([])
      processedPageKeysRef.current = new Set()
      return
    }

    const currentKeys = processedPageKeysRef.current
    let hasNewData = false

    const appendedPages = data.pages.flatMap((page) => {
      const nextKey = page?.paging?.next ?? "end"
      if (currentKeys.has(nextKey)) {
        return []
      }
      currentKeys.add(nextKey)
      hasNewData = true
      return page?.data ?? []
    })

    if (hasNewData) {
      setPages((prevPages) => {
        const combined = [...prevPages, ...(appendedPages as FacebookPageWithStatus[])]
        const uniqueById = new Map<string, FacebookPageWithStatus>()
        combined.forEach((page) => {
          if (page?.id) {
            uniqueById.set(page.id, page)
          }
        })

        return Array.from(uniqueById.values())
      })
    }
  }, [data?.pages])

  const pagesWithPending = useMemo(() => {
    return pages.map((page) => {
      const pending = pendingChanges.get(page.id)
      return pending !== undefined ? { ...page, isConnected: pending } : page
    })
  }, [pages, pendingChanges])

  // Filter pages based on search query
  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return pagesWithPending

    const query = searchQuery.toLowerCase()

    return pagesWithPending.filter(
      (page) =>
        page.name?.toLowerCase().includes(query) ||
        page.id?.toLowerCase().includes(query) ||
        page.category?.toLowerCase().includes(query),
    )
  }, [pagesWithPending, searchQuery])

  // Listen for real-time sync and webhook status updates via WebSocket
  useFacebookSyncStatus({
    socket,
    onSyncStatusUpdate: useCallback((update: FacebookSyncStatusUpdate) => {
      setPages((prevPages) => {
        return prevPages.map((page) => {
          // Update the matching page with new sync status
          if (page.channelId === update.channelId || page.id === update.pageId) {
            return {
              ...page,
              syncStatus: update.syncStatus as any,
              lastSyncedAt: update.lastSyncedAt ? new Date(update.lastSyncedAt) : undefined,
            }
          }
          return page
        })
      })
    }, []),
    onWebhookStatusUpdate: useCallback((update: FacebookWebhookStatusUpdate) => {
      setPages((prevPages) => {
        return prevPages.map((page) => {
          // Update the matching page with new webhook status
          if (page.channelId === update.channelId || page.id === update.pageId) {
            return {
              ...page,
              webhookStatus: update.webhookStatus as any,
            }
          }
          return page
        })
      })
    }, []),
  })

  // Handle toggle - update ngay lập tức
  const handleToggle = useCallback(
    (pageId: string) => {
      setPendingChanges((prev) => {
        const newMap = new Map(prev)
        const page = pagesWithPending.find((p) => p.id === pageId)
        const currentValue = page?.isConnected ?? false
        const pendingValue = prev.get(pageId)

        // Nếu chưa có pending change, toggle từ current value
        // Nếu đã có pending change, toggle từ pending value
        const currentState = pendingValue !== undefined ? pendingValue : currentValue
        const newState = !currentState

        // Nếu newState === originalValue thì xóa khỏi Map (không có change)
        if (newState === currentValue) {
          newMap.delete(pageId)
        } else {
          newMap.set(pageId, newState)
        }

        return newMap
      })
    },
    [pagesWithPending],
  )

  const ACCESS_KEYS = useMemo(() => Object.keys(TASK_INFO), [])

  const handleConnectAll = useCallback(() => {
    setPendingChanges((prev) => {
      const newMap = new Map(prev)

      // Tìm tất cả pages chưa kết nối
      const disconnectedPages = filteredPages.filter((page) => {
        const currentValue = page.isConnected ?? false
        const pendingValue = prev.get(page.id)
        const effectiveValue = pendingValue !== undefined ? pendingValue : currentValue
        return !effectiveValue
      })

      // Đánh dấu tất cả là kết nối
      disconnectedPages.forEach((page) => {
        const originalValue = page.isConnected ?? false
        // Nếu originalValue đã là true, xóa khỏi map (không change)
        if (originalValue === true) {
          newMap.delete(page.id)
        } else {
          newMap.set(page.id, true)
        }
      })

      return newMap
    })
  }, [filteredPages])

  const handleDisconnectAll = useCallback(() => {
    setPendingChanges((prev) => {
      const newMap = new Map(prev)

      // Tìm tất cả pages đã kết nối
      const connectedPages = filteredPages.filter((page) => {
        const currentValue = page.isConnected ?? false
        const pendingValue = prev.get(page.id)
        const effectiveValue = pendingValue !== undefined ? pendingValue : currentValue
        return effectiveValue
      })

      // Đánh dấu tất cả là ngắt kết nối
      connectedPages.forEach((page) => {
        const originalValue = page.isConnected ?? false
        // Nếu originalValue đã là false, xóa khỏi map (không change)
        if (originalValue === false) {
          newMap.delete(page.id)
        } else {
          newMap.set(page.id, false)
        }
      })

      return newMap
    })
  }, [filteredPages])

  const handleApplyChanges = async () => {
    if (!accountId) return
    if (pendingChanges.size === 0) {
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
      setLoading(true)

      // Process in batches of 20
      let successCount = 0
      let failedCount = 0

      for (let i = 0; i < allEntries.length; i += BATCH_SIZE) {
        const batch = allEntries.slice(i, i + BATCH_SIZE)

        const payload: FacebookPageWithStatus[] = batch.map(([id, isConnected]) => {
          const original = pages.find((p) => p.id === id)
          return {
            ...(original ?? { id }),
            isConnected,
            initialConnected: original?.isConnected ?? false,
          } as FacebookPageWithStatus
        })

        try {
          const res = await connectFacebookPages(accountId, payload)
          if (!res?.success) throw new Error(res?.message || "Kết nối thất bại")

          successCount += batch.length

          // Update pages state với channelId và accountChannelId từ response
          const pageChannelMap = res?.data?.pageChannelMap as
            | Array<{
                pageId: string
                channelId: string | number
                accountChannelId?: string
              }>
            | undefined

          setPages((prevPages) =>
            prevPages.map((page) => {
              const newValue = pendingChanges.get(page.id)
              if (newValue !== undefined) {
                // Tìm channelId và accountChannelId tương ứng từ response
                const channelMapping = pageChannelMap?.find((m) => m.pageId === page.id)
                return {
                  ...page,
                  isConnected: newValue,
                  initialConnected: newValue,
                  // Set channelId và accountChannelId nếu có trong response
                  ...(channelMapping?.channelId && {
                    channelId: String(channelMapping.channelId),
                  }),
                  ...(channelMapping?.accountChannelId && {
                    accountChannelId: String(channelMapping.accountChannelId),
                  }),
                }
              }
              return page
            }),
          )
        } catch (error: any) {
          failedCount += batch.length
          console.error(`Batch ${i / BATCH_SIZE + 1} failed:`, error)
        }
      }

      // Clear all pending changes
      setPendingChanges(new Map())

      if (failedCount > 0) {
        showToast({
          status: "default",
          title: "Cập nhật kết nối trang",
          content: `Đã áp dụng ${successCount}/${totalChanges} thay đổi. ${failedCount} thất bại.`,
        })
      } else {
        showToast({
          status: "success",
          title: "Cập nhật kết nối trang",
          content: `Đã đồng bộ ${totalChanges} thay đổi: ${toConnect} kết nối${toDisconnect ? `, ${toDisconnect} ngắt` : ""}.`,
        })
      }
    } catch (error: any) {
      showToast({
        status: "failed",
        title: "Cập nhật kết nối trang",
        content: `Có lỗi khi áp dụng thay đổi. ${error?.message || ""}`,
      })
    } finally {
      setLoading(false)
    }
  }

  function handleCheckWebhook(
    channelId: string,
    pageId: string,
    pageName: string,
    accessToken: string,
  ) {
    setWebhookModal({ isOpen: true, channelId, pageId, pageName, accessToken })
  }

  // Callback to update webhook status from modal
  const handleWebhookStatusUpdate = useCallback((pageId: string, webhookStatus: string) => {
    setPages((prevPages) => {
      return prevPages.map((page) => {
        if (page.id === pageId) {
          return {
            ...page,
            webhookStatus: webhookStatus as any,
          }
        }
        return page
      })
    })
  }, [])

  // Ad Owner role handlers
  const handleAdOwnerSelectionChange = useCallback(
    (accountChannelId: string, selected: boolean, original: boolean) => {
      setAdOwnerPendingChanges((prev) => {
        const next = new Map(prev)
        if (selected === original) {
          next.delete(accountChannelId)
        } else {
          next.set(accountChannelId, selected)
        }
        return next
      })
    },
    [],
  )

  const handleApplyAdOwner = useCallback(async () => {
    if (adOwnerPendingChanges.size === 0) {
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Chưa chọn trang nào để áp dụng quyền quảng cáo.",
      })
      return
    }

    const entries = Array.from(adOwnerPendingChanges.entries())
    const assignIds: string[] = []
    const removeIds: string[] = []

    for (const [accountChannelId, selected] of entries) {
      const page = filteredPages.find((item) => item.accountChannelId === accountChannelId)
      if (!page) continue
      const roles = Array.isArray(page.roles) ? page.roles : []
      const original = roles.includes(AccountChannelRole.AD_OWNER)
      if (selected === original) continue
      if (selected) {
        assignIds.push(accountChannelId)
      } else {
        removeIds.push(accountChannelId)
      }
    }

    if (assignIds.length === 0 && removeIds.length === 0) {
      setAdOwnerPendingChanges(new Map())
      return
    }

    const MAX_BATCH = 50

    const processInBatches = async (ids: string[], assign: boolean) => {
      let updated = 0
      for (let i = 0; i < ids.length; i += MAX_BATCH) {
        const chunk = ids.slice(i, i + MAX_BATCH)
        if (chunk.length === 0) continue
        const result = await updateAccountChannelRoles({
          accountChannelIds: chunk,
          role: AccountChannelRole.AD_OWNER,
          assign,
        })
        updated += result?.updated ?? chunk.length
      }
      return updated
    }

    try {
      setAdOwnerApplying(true)
      let updatedCount = 0

      if (assignIds.length > 0) {
        updatedCount += await processInBatches(assignIds, true)
      }

      if (removeIds.length > 0) {
        updatedCount += await processInBatches(removeIds, false)
      }

      const changesMap = new Map(entries)

      setPages((prev) =>
        prev.map((item) => {
          const accountChannelId = item.accountChannelId
          if (!accountChannelId || !changesMap.has(accountChannelId)) {
            return item
          }

          const shouldAssign = changesMap.get(accountChannelId) as boolean
          const roleSet = new Set(item.roles ?? [])

          if (shouldAssign) {
            roleSet.add(AccountChannelRole.AD_OWNER)
          } else {
            roleSet.delete(AccountChannelRole.AD_OWNER)
          }

          const updatedRoles = Array.from(roleSet)

          return {
            ...item,
            roles: updatedRoles,
          }
        }),
      )

      setAdOwnerPendingChanges(new Map())

      const totalChanges = entries.length
      const assignedCount = assignIds.length
      const removedCount = removeIds.length

      showToast({
        status: updatedCount === totalChanges ? "success" : "default",
        title: "Áp dụng quyền quảng cáo",
        content:
          updatedCount === totalChanges
            ? `Đã cập nhật quyền cho ${assignedCount} trang và gỡ khỏi ${removedCount} trang.`
            : `Đã cập nhật ${updatedCount}/${totalChanges} trang.`,
      })
    } catch (error: any) {
      const message = error instanceof Error ? error.message : ""
      showToast({
        status: "failed",
        title: "Áp dụng quyền quảng cáo thất bại",
        content: message ? `Có lỗi xảy ra: ${message}` : "Vui lòng thử lại sau.",
      })
    } finally {
      setAdOwnerApplying(false)
    }
  }, [filteredPages, adOwnerPendingChanges])

  const handleSelectAdOwnerAllConnected = useCallback(() => {
    // Tính toán trạng thái hiện tại: nếu đã checked thì bỏ chọn tất cả, nếu chưa thì chọn tất cả
    const selectablePages = filteredPages.filter(
      (page) => page.initialConnected && page.accountChannelId !== undefined,
    )

    let allSelected = true
    let allUnselected = true

    selectablePages.forEach((page) => {
      const accountChannelId = page.accountChannelId
      if (!accountChannelId) return

      const roles = Array.isArray(page.roles) ? page.roles : []
      const originalAdOwnerApplied = roles.includes(AccountChannelRole.AD_OWNER)
      const pendingAdOwnerValue = adOwnerPendingChanges.get(accountChannelId)
      const adOwnerSelected = pendingAdOwnerValue ?? originalAdOwnerApplied

      if (adOwnerSelected) {
        allUnselected = false
      } else {
        allSelected = false
      }
    })

    const isCurrentlyChecked = allSelected && !allUnselected
    const shouldSelectAll = !isCurrentlyChecked

    setAdOwnerPendingChanges((prev) => {
      const next = new Map(prev)

      filteredPages.forEach((page) => {
        const accountChannelId = page.accountChannelId
        // Chỉ chọn các pages đã kết nối ban đầu và có accountChannelId
        if (!page.initialConnected || !accountChannelId) {
          return
        }

        const roles = Array.isArray(page.roles) ? page.roles : []
        const originalAssigned = roles.includes(AccountChannelRole.AD_OWNER)

        if (shouldSelectAll) {
          // Chọn tất cả: nếu chưa có role thì thêm vào pending changes
          if (!originalAssigned) {
            next.set(accountChannelId, true)
          } else {
            // Nếu đã có role và có pending change (đang bỏ chọn), thì xóa pending change
            if (prev.has(accountChannelId)) {
              next.delete(accountChannelId)
            }
          }
        } else {
          // Bỏ chọn tất cả: nếu đã có role thì thêm vào pending changes để bỏ chọn
          if (originalAssigned) {
            next.set(accountChannelId, false)
          } else {
            // Nếu chưa có role và có pending change (đang chọn), thì xóa pending change
            if (prev.has(accountChannelId)) {
              next.delete(accountChannelId)
            }
          }
        }
      })

      return next
    })

    showToast({
      status: "success",
      title: shouldSelectAll ? "Đã chọn trang" : "Đã bỏ chọn trang",
      content: shouldSelectAll
        ? "Đã chọn quyền quảng cáo cho các trang đã kết nối. Nhấn 'Áp dụng thay đổi quyền' để lưu."
        : "Đã bỏ chọn quyền quảng cáo cho các trang đã kết nối. Nhấn 'Áp dụng thay đổi quyền' để lưu.",
    })
  }, [filteredPages, adOwnerPendingChanges])

  const hasAdOwnerSelectableItems = useMemo(() => {
    return filteredPages.some(
      (page) => page.initialConnected && page.accountChannelId !== undefined,
    )
  }, [filteredPages])

  const adOwnerPendingCount = adOwnerPendingChanges.size

  // Tính toán trạng thái checkbox "select all" trong header
  const adOwnerSelectAllState = useMemo(() => {
    const selectablePages = filteredPages.filter(
      (page) => page.initialConnected && page.accountChannelId !== undefined,
    )

    if (selectablePages.length === 0) {
      return { checked: false, hasChanges: false, indeterminate: false }
    }

    let allSelected = true
    let allUnselected = true
    let hasAnyChanges = false

    selectablePages.forEach((page) => {
      const accountChannelId = page.accountChannelId
      if (!accountChannelId) return

      const roles = Array.isArray(page.roles) ? page.roles : []
      const originalAdOwnerApplied = roles.includes(AccountChannelRole.AD_OWNER)
      const pendingAdOwnerValue = adOwnerPendingChanges.get(accountChannelId)
      const adOwnerSelected = pendingAdOwnerValue ?? originalAdOwnerApplied
      const adOwnerHasChanges = pendingAdOwnerValue !== undefined

      if (adOwnerSelected) {
        allUnselected = false
      } else {
        allSelected = false
      }

      if (adOwnerHasChanges) {
        hasAnyChanges = true
      }
    })

    return {
      checked: allSelected && !allUnselected,
      hasChanges: hasAnyChanges,
      indeterminate: !allSelected && !allUnselected,
    }
  }, [filteredPages, adOwnerPendingChanges])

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
            onApplyRoleChanges={handleApplyAdOwner}
            disabled={loading || !accountId}
            hasItems={filteredPages.length > 0}
            pendingChangesCount={pendingChanges.size}
            isApplying={loading}
            rolePendingChangesCount={adOwnerPendingCount}
            isApplyingRole={adOwnerApplying}
          />
        </div>
      </div>

      <div className="overflow-hidden border border-line rounded">
        <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-[82vh] relative">
          {!visibleLoading && !loading && filteredPages.length === 0 && (
            <div className="absolute inset-0 flex items-center justify-center z-30 bg-white/90">
              <div className="text-center text-slate-500">
                <p className="text-sm font-medium">Không có dữ liệu</p>
                <p className="text-xs mt-1">Không tìm thấy trang nào</p>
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
                  className="px-3 py-2 border-r border-b border-line text-center max-w-[80px] min-w-[80px]"
                />
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[160px] max-w-[160px] w-[160px]"
                >
                  Hành động
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[480px] max-w-[480px] w-[480px]"
                >
                  Trang
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line text-center max-w-[120px] min-w-[120px]"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span>Quảng cáo</span>
                    <HeaderRoleCheckbox
                      enabled={hasAdOwnerSelectableItems && !isFetching}
                      checked={adOwnerSelectAllState.checked}
                      hasChanges={adOwnerSelectAllState.hasChanges}
                      onChange={handleSelectAdOwnerAllConnected}
                    />
                  </div>
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[120px] text-center"
                >
                  Webhook
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[120px] text-center"
                >
                  Đồng bộ
                </th>
                <th rowSpan={2} className="px-3 py-2 border-r border-b border-line min-w-[220px]">
                  Doanh nghiệp <br /> (Business Manager)
                </th>
                <th
                  rowSpan={2}
                  className="px-3 py-2 border-r border-b border-line min-w-[220px]"
                >
                  Dataset
                </th>
                <th
                  colSpan={ACCESS_KEYS.length}
                  className="px-3 py-2 border-r border-b border-line text-center"
                >
                  Quyền truy cập
                </th>
              </tr>
              <tr>
                {ACCESS_KEYS.map((key) => (
                  <th
                    key={key}
                    className="border-r border-b border-line px-6 py-2 text-center whitespace-nowrap"
                  >
                    {TASK_INFO[key].label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {visibleLoading && filteredPages.length === 0 ? (
                <FacebookChannelSkeletonRows accessKeys={ACCESS_KEYS} />
              ) : (
                filteredPages.map((p) => {
                  const accountChannelId = p.accountChannelId
                  const roles = Array.isArray(p.roles) ? p.roles : []
                  const originalAdOwnerApplied = roles.includes(AccountChannelRole.AD_OWNER)
                  const pendingAdOwnerValue =
                    accountChannelId !== undefined
                      ? adOwnerPendingChanges.get(accountChannelId)
                      : undefined
                  const adOwnerSelected =
                    accountChannelId !== undefined
                      ? (pendingAdOwnerValue ?? originalAdOwnerApplied)
                      : false
                  const adOwnerHasChanges =
                    accountChannelId !== undefined && pendingAdOwnerValue !== undefined
                  // Enable chỉ khi đã được kết nối ban đầu (initialConnected) và có accountChannelId
                  // Không enable khi chỉ có pending change (chưa apply)
                  const adOwnerSelectionEnabled = Boolean(
                    p.initialConnected && accountChannelId !== undefined,
                  )

                  return (
                    <FacebookChannelItem
                      key={p.id}
                      item={p}
                      accessKeys={ACCESS_KEYS}
                      pendingChange={pendingChanges.get(p.id)}
                      onToggle={handleToggle}
                      onCheckWebhook={handleCheckWebhook}
                      adOwnerSelectionEnabled={adOwnerSelectionEnabled}
                      adOwnerSelected={adOwnerSelected}
                      adOwnerHasChanges={adOwnerHasChanges}
                      onAdOwnerSelectionChange={
                        adOwnerSelectionEnabled
                          ? (next) => {
                              if (!accountChannelId) {
                                showToast({
                                  status: "default",
                                  title: "Vui lòng áp dụng kết nối trước",
                                  content:
                                    "Vui lòng áp dụng kết nối trang trước khi chọn quyền quảng cáo.",
                                })
                                return
                              }
                              handleAdOwnerSelectionChange(
                                accountChannelId,
                                next,
                                originalAdOwnerApplied,
                              )
                            }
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
          total={filteredPages.length}
        />
      </div>

      {/* Page Settings Modal */}
      <PageSettingsModal
        isOpen={webhookModal.isOpen}
        onClose={() =>
          setWebhookModal({
            isOpen: false,
            channelId: null,
            pageId: null,
            pageName: null,
            accessToken: null,
          })
        }
        channelId={webhookModal.channelId}
        pageId={webhookModal.pageId}
        pageName={webhookModal.pageName}
        accessToken={webhookModal.accessToken}
        onWebhookStatusUpdate={handleWebhookStatusUpdate}
      />
    </div>
  )
}
