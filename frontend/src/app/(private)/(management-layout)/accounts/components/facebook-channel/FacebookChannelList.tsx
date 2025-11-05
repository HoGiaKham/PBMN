"use client"

import Button from "@/components/common/button/Button"
import SearchInput from "@/components/common/form/SearchInput"
import InfiniteFooter from "@/components/common/InfiniteFooter"
import { showToast } from "@/components/common/ToastMessage"
import { useSocket } from "@/context/SocketContext"
import { Account } from "@/features/account/types"
import { connectFacebookPages } from "@/features/facebook/services/facebook-service"
import { FacebookPageWithStatus } from "@/features/channel/types"
import { useFacebookPagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookPagesQuery"
import {
  FacebookSyncStatusUpdate,
  FacebookWebhookStatusUpdate,
  useFacebookSyncStatus,
} from "@/hooks/useFacebookSyncStatus"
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

  // Đơn giản: Map<pageId, boolean> - true = connect, false = disconnect
  const [pendingChanges, setPendingChanges] = useState<Map<string, boolean>>(new Map())

  // Track search query
  const [searchQuery, setSearchQuery] = useState("")

  // Track số lượng pages đã được xử lý để chỉ append page mới
  const processedPagesCountRef = useRef<number>(0)
  // Track data reference để detect khi data thay đổi (không chỉ length)
  const dataPagesRef = useRef<any[]>([])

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

  // Append page mới vào state thay vì flatMap lại toàn bộ
  useEffect(() => {
    if (!data?.pages || data.pages.length === 0) {
      setPages([])
      processedPagesCountRef.current = 0
      dataPagesRef.current = []
      return
    }

    // Check xem data có thay đổi về mặt reference không (data mới từ API)
    const hasDataChanged = data.pages !== dataPagesRef.current

    // Reset và rebuild từ đầu nếu data reference thay đổi (data mới từ API)
    // Hoặc nếu số lượng pages giảm (ví dụ: filter thay đổi)
    if (hasDataChanged || data.pages.length < processedPagesCountRef.current) {
      // Reset và rebuild từ đầu để đảm bảo sync với API
      setPages([])
      processedPagesCountRef.current = 0
      dataPagesRef.current = data.pages
    }

    // Chỉ xử lý pages mới chưa được xử lý
    const newPages = data.pages.slice(processedPagesCountRef.current)
    if (newPages.length > 0) {
      const newItems: FacebookPageWithStatus[] = newPages.flatMap((p) => p.data ?? [])
      setPages((prevPages) => {
        // Append vào cuối, tránh duplicate bằng cách check pageId
        const existingIds = new Set(prevPages.map((p) => p.id))
        const uniqueNewItems = newItems.filter((item) => !existingIds.has(item.id))

        return [...prevPages, ...uniqueNewItems]
      })
      processedPagesCountRef.current = data.pages.length
    }

    // Update ref để track lần sau
    dataPagesRef.current = data.pages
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
        const page = pages.find((p) => p.id === pageId)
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
    [pages],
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

    const disconnectedCount = filteredPages.filter((p) => !(p.isConnected ?? false)).length
    showToast({
      status: "success",
      title: "Đánh dấu kết nối",
      content: `Đã đánh dấu kết nối ${disconnectedCount} trang. Nhấn "Áp dụng thay đổi" để xác nhận.`,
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

    const connectedCount = filteredPages.filter((p) => p.isConnected ?? false).length
    showToast({
      status: "success",
      title: "Đánh dấu ngắt kết nối",
      content: `Đã đánh dấu ngắt kết nối ${connectedCount} trang. Nhấn "Áp dụng thay đổi" để xác nhận.`,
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

          // Update pages state với channelId từ response
          const pageChannelMap = res?.data?.pageChannelMap as
            | Array<{ pageId: string; channelId: number }>
            | undefined

          setPages((prevPages) =>
            prevPages.map((page) => {
              const newValue = pendingChanges.get(page.id)
              if (newValue !== undefined) {
                // Tìm channelId tương ứng từ response
                const channelMapping = pageChannelMap?.find(
                  (m) => m.pageId === page.id,
                )
                return {
                  ...page,
                  isConnected: newValue,
                  initialConnected: newValue,
                  // Set channelId nếu có trong response
                  ...(channelMapping?.channelId && {
                    channelId: channelMapping.channelId,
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
    channelId: number,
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
            disabled={loading || !accountId || pendingChanges.size === 0}
          >
            {loading
              ? "Đang áp dụng..."
              : `Áp dụng thay đổi${pendingChanges.size > 0 ? ` (${pendingChanges.size})` : ""}`}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden border border-line rounded">
        <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-[82vh]">
          <table
            className="w-full text-[0.825rem] border-separate border-spacing-0"
            style={{ minWidth: 1000 }}
          >
            <thead className="bg-slate-100 text-left sticky top-0 z-10">
              <tr>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line text-center max-w-[80px] min-w-[80px]"
                />
                <th
                  rowSpan={2}
                  className="px-3 py-2.5 border-r border-b border-line text-center max-w-[80px] min-w-[80px]"
                >
                  STT
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[480px] max-w-[480px]"
                >
                  Tài khoản
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[100px] text-center"
                >
                  Webhook
                </th>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line min-w-[100px] text-center"
                >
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
              {filteredPages.map((p, index) => (
                <FacebookChannelItem
                  key={p.id}
                  item={p}
                  accessKeys={ACCESS_KEYS}
                  index={index}
                  pendingChange={pendingChanges.get(p.id)}
                  onToggle={handleToggle}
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
