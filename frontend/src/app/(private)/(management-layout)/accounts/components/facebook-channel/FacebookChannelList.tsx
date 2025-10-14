"use client"

import Button from "@/components/common/button/Button"
import { showToast } from "@/components/common/ToastMessage"
import { Account } from "@/features/account/types"
import { connectFacebookPages } from "@/features/facebook/services/facebook-service"
import { FacebookPageWithStatus } from "@/features/facebook/types"
import { useFacebookPagesInfiniteQuery } from "@/hooks/queries/infinite/useFacebookPagesQuery"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import FacebookChannelItem from "./FacebookChannelItem"
import InfiniteFooter from "@/components/common/InfiniteFooter"
import WebhookDetailsModal from "./WebhookDetailsModal"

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
    accessToken: string | null
  }>({ isOpen: false, channelId: null, pageId: null, accessToken: null })

  // Map<id, { next: boolean, baseline: boolean }>
  const overridesRef = useRef<Map<string, { next: boolean; baseline: boolean }>>(new Map())
  const [changeCount, setChangeCount] = useState(0)
  const [baselineTick, setBaselineTick] = useState(0) // tăng sau khi apply

  // Merge dữ liệu fetch vào state (KHÔNG dùng state để toggle nữa)
  useEffect(() => {
    const flat: FacebookPageWithStatus[] = data?.pages?.flatMap((p) => p.data ?? []) ?? []
    setPages(flat)
  }, [data?.pages])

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
    pages.forEach((page) => {
      const baseline = page.isConnected ?? false
      const next = true // Kết nối tất cả
      
      if (next === baseline) {
        map.delete(page.id)
      } else {
        map.set(page.id, { next, baseline })
      }
    })
    setChangeCount(map.size)
    showToast({
      status: "success",
      title: "Đánh dấu kết nối tất cả",
      content: `Đã đánh dấu kết nối ${pages.length} trang. Nhấn "Áp dụng thay đổi" để xác nhận.`,
    })
  }, [pages])

  const handleDisconnectAll = useCallback(() => {
    const map = overridesRef.current
    pages.forEach((page) => {
      const baseline = page.isConnected ?? false
      const next = false // Ngắt kết nối tất cả
      
      if (next === baseline) {
        map.delete(page.id)
      } else {
        map.set(page.id, { next, baseline })
      }
    })
    setChangeCount(map.size)
    showToast({
      status: "success",
      title: "Đánh dấu ngắt kết nối tất cả",
      content: `Đã đánh dấu ngắt kết nối ${pages.length} trang. Nhấn "Áp dụng thay đổi" để xác nhận.`,
    })
  }, [pages])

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

    const entries = Array.from(overridesRef.current.entries())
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

      showToast({
        status: "success",
        title: "Cập nhật kết nối trang",
        content: `Đã đồng bộ thay đổi: ${toConnect} kết nối${toDisconnect ? `, ${toDisconnect} ngắt` : ""}.`,
      })

      overridesRef.current.clear()
      setChangeCount(0)
      setBaselineTick((t) => t + 1) // phát tín hiệu cho từng item commit baseline = current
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

  function handleCheckWebhook(channelId: number, pageId: string, accessToken: string) {
    setWebhookModal({ isOpen: true, channelId, pageId, accessToken })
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
    <div className="w-full">
      <div className="mb-3 flex gap-3 justify-between items-center">
        <h3 className="font-semibold text-lg">Danh sách trang Facebook</h3>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleConnectAll}
            disabled={loading || !accountId || pages.length === 0}
          >
            Kết nối tất cả
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleDisconnectAll}
            disabled={loading || !accountId || pages.length === 0}
          >
            Ngắt kết nối tất cả
          </Button>
          <Button
            type="button"
            onClick={handleApplyChanges}
            disabled={loading || !accountId || changeCount === 0}
          >
            {loading
              ? "Đang áp dụng..."
              : `Áp dụng thay đổi${changeCount ? ` (${changeCount})` : ""}`}
          </Button>
        </div>
      </div>

      <div className="overflow-hidden border border-line rounded">
        <div ref={containerRef} className="custom-scrollbar overflow-scroll max-h-[85vh]">
          <table
            className="w-full text-[0.85rem] border-separate border-spacing-0"
            style={{ minWidth: 1000 }}
          >
            <thead className="bg-slate-100 text-left sticky top-0 z-10">
              <tr>
                <th
                  rowSpan={2}
                  className="px-4 py-2.5 border-r border-b border-line text-center min-w-[80px]}"
                />
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[500px]">
                  Tài khoản
                </th>
                <th rowSpan={2} className="px-4 py-2.5 border-r border-b border-line min-w-[180px]">
                  Trạng thái webhook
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
              {pages.map((p) => (
                <FacebookChannelItem
                  key={p.id}
                  item={p}
                  accessKeys={ACCESS_KEYS}
                  onDesiredChange={handleDesiredChange}
                  baselineTick={baselineTick}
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
          total={pages.length}
        />
      </div>

      {/* Webhook Details Modal */}
      <WebhookDetailsModal
        isOpen={webhookModal.isOpen}
        onClose={() =>
          setWebhookModal({ isOpen: false, channelId: null, pageId: null, accessToken: null })
        }
        channelId={webhookModal.channelId}
        accessToken={webhookModal.accessToken}
        pageId={webhookModal.pageId}
      />
    </div>
  )
}
