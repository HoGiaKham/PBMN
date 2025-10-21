"use client"

import Button from "@/components/common/button/Button"
import SearchInput from "@/components/common/form/SearchInput"
import InfiniteFooter from "@/components/common/InfiniteFooter"
import { showToast } from "@/components/common/ToastMessage"
import { useSocket } from "@/context/SocketContext"
import { Account } from "@/features/account/types"
import { connectFacebookPages } from "@/features/facebook/services/facebook-service"
import { FacebookPageWithStatus } from "@/features/facebook/types"
import { useFacebookPagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookPagesQuery"
import {
  FacebookSyncStatusUpdate,
  FacebookWebhookStatusUpdate,
  useFacebookSyncStatus,
} from "@/hooks/useFacebookSyncStatus"
import { useQueryClient } from "@tanstack/react-query"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FacebookChannelItem from "./FacebookChannelItem"
import PageSettingsModal from "./PageSettingsModal"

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
  const queryClient = useQueryClient()

  const { data, hasNextPage, fetchNextPage, isFetchingNextPage } = useFacebookPagesInfiniteQuery({
    internalAccountId: accountId,
    accessToken,
    limit: 50,
  })

  const [pages, setPages] = useState<FacebookPageWithStatus[]>([])
  const [loading, setLoading] = useState(false)
  const [webhookModal, setWebhookModal] = useState<{
    isOpen: boolean
    channelId: number | null
    pageId: string | null
    pageName: string | null
    accessToken: string | null
  }>({ isOpen: false, channelId: null, pageId: null, pageName: null, accessToken: null })

  // Map<id, { next: boolean, baseline: boolean }>
  const overridesRef = useRef<Map<string, { next: boolean; baseline: boolean }>>(new Map())
  const [changeCount, setChangeCount] = useState(0)
  const [baselineTick, setBaselineTick] = useState(0) // tăng sau khi apply
  const [bulkChangeTick, setBulkChangeTick] = useState(0) // trigger khi bulk connect/disconnect

  // Track search query
  const [searchQuery, setSearchQuery] = useState("")

  // Filter pages based on search query
  const filteredPages = useMemo(() => {
    if (!searchQuery.trim()) return pages

    const query = searchQuery.toLowerCase()
    return pages.filter(
      (page) =>
        page.name?.toLowerCase().includes(query) ||
        page.id?.toLowerCase().includes(query) ||
        page.category?.toLowerCase().includes(query),
    )
  }, [pages, searchQuery])

  // Merge dữ liệu fetch vào state (KHÔNG dùng state để toggle nữa)
  useEffect(() => {
    const flat: FacebookPageWithStatus[] = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setPages(flat)
  }, [data?.pages])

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
              syncMessage: update.syncMessage,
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

  // Track pages with long-running sync for warnings (no auto-fail)
  const [longRunningSyncPages, setLongRunningSyncPages] = useState<Set<string>>(new Set())

  useEffect(() => {
    const SYNC_WARNING_TIMEOUT = 2 * 60 * 1000 // 2 minutes warning threshold

    const interval = setInterval(() => {
      const now = Date.now()
      const longRunning = new Set<string>()

      pages.forEach((page) => {
        // Check if page is syncing for too long
        if (page.syncStatus === "SYNCING" && page.lastSyncedAt) {
          const lastSyncTime = new Date(page.lastSyncedAt).getTime()
          const elapsed = now - lastSyncTime

          // Mark as long-running if syncing for more than 2 minutes
          if (elapsed > SYNC_WARNING_TIMEOUT) {
            longRunning.add(page.id)
          }
        }
      })

      setLongRunningSyncPages(longRunning)
    }, 10000) // Check every 10 seconds

    return () => clearInterval(interval)
  }, [pages])

  // Callback ổn định để item báo về mong muốn mới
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

  const ACCESS_KEYS = useMemo(() => Object.keys(TASK_INFO), [])

  const handleConnectAll = useCallback(() => {
    const map = overridesRef.current
    const MAX_CHANGES = 50

    // Use filtered pages for connect all
    const disconnectedPages = filteredPages
      .filter((page) => !(page.isConnected ?? false))
      .slice(0, MAX_CHANGES)

    disconnectedPages.forEach((page) => {
      const baseline = page.isConnected ?? false
      const next = true // Kết nối
      map.set(page.id, { next, baseline })
    })

    setChangeCount(map.size)
    setBulkChangeTick((t) => t + 1) // Trigger items to update their toggle

    const totalDisconnected = filteredPages.filter((page) => !(page.isConnected ?? false)).length
    const selected = disconnectedPages.length

    showToast({
      status: "success",
      title: "Đánh dấu kết nối",
      content: `Đã đánh dấu kết nối ${selected} trang${totalDisconnected > MAX_CHANGES ? ` (giới hạn ${MAX_CHANGES}/${totalDisconnected} trang chưa kết nối)` : ""}. Nhấn "Áp dụng thay đổi" để xác nhận.`,
    })
  }, [filteredPages])

  const handleDisconnectAll = useCallback(() => {
    const map = overridesRef.current
    const MAX_CHANGES = 50

    // Use filtered pages for disconnect all
    const connectedPages = filteredPages
      .filter((page) => (page.isConnected ?? false))
      .slice(0, MAX_CHANGES)

    connectedPages.forEach((page) => {
      const baseline = page.isConnected ?? false
      const next = false // Ngắt kết nối
      map.set(page.id, { next, baseline })
    })

    setChangeCount(map.size)
    setBulkChangeTick((t) => t + 1) // Trigger items to update their toggle

    const totalConnected = filteredPages.filter((page) => (page.isConnected ?? false)).length
    const selected = connectedPages.length

    showToast({
      status: "success",
      title: "Đánh dấu ngắt kết nối",
      content: `Đã đánh dấu ngắt kết nối ${selected} trang${totalConnected > MAX_CHANGES ? ` (giới hạn ${MAX_CHANGES}/${totalConnected} trang đã kết nối)` : ""}. Nhấn "Áp dụng thay đổi" để xác nhận.`,
    })
  }, [filteredPages])

  const handleApplyChanges = async () => {
    if (!accountId) return
    if (overridesRef.current.size === 0) {
      showToast({
        status: "failed",
        title: "Không có thay đổi",
        content: "Không có thay đổi nào cần áp dụng.",
      })
      return
    }

    const MAX_CHANGES = 50
    const allEntries = Array.from(overridesRef.current.entries())

    // Limit tối đa 50 changes
    if (allEntries.length > MAX_CHANGES) {
      showToast({
        status: "failed",
        title: "Vượt quá giới hạn",
        content: `Chỉ có thể áp dụng tối đa ${MAX_CHANGES} thay đổi cùng lúc. Hiện tại có ${allEntries.length} thay đổi. Vui lòng giảm số lượng.`,
      })
      return
    }

    const entries = allEntries.slice(0, MAX_CHANGES)
    const payload: FacebookPageWithStatus[] = entries.map(([id, v]) => {
      const original = pages.find((p) => p.id === id)
      return {
        ...(original ?? { id }),
        isConnected: v.next,
        initialConnected: v.baseline,
      } as FacebookPageWithStatus
    })
    const toConnect = entries.filter(([, v]) => v.next && !v.baseline).length
    const toDisconnect = entries.filter(([, v]) => !v.next && v.baseline).length

    try {
      setLoading(true)
      const res = await connectFacebookPages(accountId, payload)
      if (!res?.success) throw new Error(res?.message || "Kết nối thất bại")

      // Clone overrides before clearing
      const overridesClone = new Map(overridesRef.current)

      // Update pages state optimistically with new isConnected values
      setPages((prevPages) =>
        prevPages.map((page) => {
          const override = overridesClone.get(page.id)
          if (override) {
            return {
              ...page,
              isConnected: override.next,
              initialConnected: override.next,
            }
          }
          return page
        })
      )

      // Clear all changes and reset state AFTER updating
      overridesRef.current.clear()
      setChangeCount(0)
      setBaselineTick((t) => t + 1) // phát tín hiệu cho từng item commit baseline = current

      showToast({
        status: "success",
        title: "Cập nhật kết nối trang",
        content: `Đã đồng bộ ${entries.length} thay đổi: ${toConnect} kết nối${toDisconnect ? `, ${toDisconnect} ngắt` : ""}.`,
      })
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
    channelId: number,
    pageId: string,
    pageName: string,
    accessToken: string,
  ) {
    setWebhookModal({ isOpen: true, channelId, pageId, pageName, accessToken })
  }

  // Callback to update webhook status from modal
  const handleWebhookStatusUpdate = useCallback(
    (pageId: string, webhookStatus: string) => {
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
    },
    [],
  )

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
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleConnectAll}
            disabled={loading || !accountId || filteredPages.length === 0}
          >
            Kết nối tất cả
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDisconnectAll}
            disabled={loading || !accountId || filteredPages.length === 0}
          >
            Ngắt kết nối tất cả
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleApplyChanges}
            disabled={loading || !accountId || changeCount === 0}
          >
            {loading ? "Đang áp dụng..." : `Áp dụng thay đổi${changeCount ? ` (${changeCount})` : ""}`}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden border border-line rounded">
        <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-[85vh]">
          <table
            className="w-full text-[0.825rem] border-separate border-spacing-0"
            style={{ minWidth: 1000 }}
          >
            <thead className="bg-slate-100 text-left sticky top-0 z-10">
              <tr>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line text-center min-w-[80px]}"
                />
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[480px]">
                  Tài khoản
                </th>
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[100px] text-center">
                  Webhook
                </th>
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[100px] text-center">
                  Đồng bộ
                </th>
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[220px]">
                  Doanh nghiệp <br /> (Business Manager)
                </th>
                <th
                  colSpan={ACCESS_KEYS.length}
                  className="px-4 py-2.5 border-r border-b border-line text-center font-semibold"
                >
                  Quyền truy cập
                </th>
              </tr>
              <tr className="text-[0.85rem]">
                {ACCESS_KEYS.map((key) => (
                  <th
                    key={key}
                    className="border-r border-b border-line px-3 py-2 text-center min-w-[120px]"
                  >
                    {TASK_INFO[key].label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filteredPages.map((p) => (
                <FacebookChannelItem
                  key={p.id}
                  item={p}
                  accessKeys={ACCESS_KEYS}
                  onDesiredChange={handleDesiredChange}
                  baselineTick={baselineTick}
                  bulkChangeTick={bulkChangeTick}
                  pendingChanges={overridesRef.current}
                  hasLongRunningSyncWarning={longRunningSyncPages.has(p.id)}
                  onCheckWebhook={handleCheckWebhook}
                />
              ))}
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

