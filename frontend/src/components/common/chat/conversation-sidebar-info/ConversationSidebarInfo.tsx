"use client"

import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  createConversationComment,
  deleteConversationComment,
  getConversationComments,
  updateConversationComment,
  type ConversationComment,
} from "@/features/conversation-comments"
import { getConversationMetadata } from "@/features/conversation/services/conversation.service"
import type { FacebookConversation } from "@/features/conversation/types"
import type { ConversationMetadata } from "@/features/conversation/types/conversation-metadata.type"
import type { Order } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { useSendReceiptTemplate } from "@/hooks/useSendReceiptTemplate"
import clsx from "clsx"
import { useCallback, useEffect, useMemo, useState } from "react"
import { RiExpandRightLine } from "react-icons/ri"
import Button from "../../button/Button"
import { ConversationComments } from "../conversation-comment"
import ConversationOrdersList from "./ConversationOrdersList"
import ConversationTasksList from "./ConversationTasksList"
import ReferralSection from "./ReferralSection"

type TabType = "info" | "operations"

interface Props {
  conversation?: FacebookConversation
  loading?: boolean
  onSync?: () => void
  isOpen: boolean
  onClose: () => void
  isOverlay?: boolean
}

export default function ConversationSidebarInfo({
  conversation,
  loading = false,
  onSync,
  isOpen,
  onClose,
  isOverlay = false,
}: Props) {
  const { currentUser } = useAuthStore()
  const [activeTab, setActiveTab] = useState<TabType>("info")
  const [comments, setComments] = useState<ConversationComment[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [tasks, setTasks] = useState<TelesalesTask[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [reloadingMetadata, setReloadingMetadata] = useState(false)
  const [metadata, setMetadata] = useState<ConversationMetadata | null>(null)

  // Send receipt template hook
  const { handleSendReceipt } = useSendReceiptTemplate({
    conversationId: conversation?.id,
    channelId: conversation?.channelId,
    psid: conversation?.psid || "",
  })

  // Load conversation data khi conversation thay đổi
  useEffect(() => {
    if (!conversation?.id) {
      setComments([])
      setOrders([])
      setTasks([])
      return
    }

    // Load comments và metadata (metadata chứa orders và tasks)
    loadComments()
    loadMetadata()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id])

  const loadMetadata = useCallback(
    async (isReload = false) => {
      if (!conversation?.id) return
      if (isReload) {
        setReloadingMetadata(true)
      } else {
        setLoadingOrders(true)
        setLoadingTasks(true)
      }
      try {
        const metadataData = await getConversationMetadata(conversation.id.toString(), {
          psid: conversation.psid,
          conversationId: conversation.conversationId,
        })
        setMetadata(metadataData)
        // Load orders từ metadata
        setOrders(metadataData.orders || [])
        // Load tasks từ metadata
        setTasks(metadataData.tasks || [])
      } catch (error) {
        setOrders([])
        setTasks([])
      } finally {
        setLoadingOrders(false)
        setLoadingTasks(false)
        setReloadingMetadata(false)
      }
    },
    [conversation?.id, conversation?.psid, conversation?.conversationId],
  )

  const handleReloadMetadata = useCallback(() => {
    loadMetadata(true)
  }, [loadMetadata])

  const loadComments = async () => {
    if (!conversation?.id) return
    setLoadingComments(true)
    try {
      const commentsData = await getConversationComments(conversation.id)
      setComments(commentsData)
    } catch (error) {
      console.error("Failed to load comments:", error)
    } finally {
      setLoadingComments(false)
    }
  }

  const handleCreateComment = async (content: string) => {
    if (!conversation?.id) return
    try {
      const comment = await createConversationComment({
        conversationId: conversation.id,
        content,
      })
      setComments((prev) => [...prev, comment])
    } catch (error) {
      console.error("Failed to create comment:", error)
      alert("Không thể tạo comment")
    }
  }

  const handleUpdateComment = async (commentId: string, content: string) => {
    try {
      const updated = await updateConversationComment(commentId, { content })
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)))
    } catch (error) {
      console.error("Failed to update comment:", error)
      alert("Không thể cập nhật comment")
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm("Xóa comment này?")) return
    try {
      await deleteConversationComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch (error) {
      console.error("Failed to delete comment:", error)
      alert("Không thể xóa comment")
    }
  }

  const handleSendReceiptTemplate = useCallback(
    async (order: Order) => {
      try {
        await handleSendReceipt({
          recipient_name: order.customer?.name || "",
          order_number: order.orderNumber.toString(),
          currency: "VND",
          payment_method: order.paymentMethod,
          summary: {
            total_cost: Number(order.totalAmount),
            subtotal: Number(order.subtotal),
            shipping_cost: Number(order.shippingFee),
            total_tax: Number(order.tax),
          },
          elements: order.items.map((item) => ({
            title: item.title,
            quantity: item.quantity,
            price: Number(item.price),
            subtitle: item.subtitle,
          })),
          address: order.shippingAddress
            ? {
                address: order.shippingAddress.address,
                city: order.shippingAddress.city,
                state: order.shippingAddress.state,
                postal_code: order.shippingAddress.postalCode,
                country: order.shippingAddress.country,
              }
            : undefined,
        })
      } catch (error) {
        console.error("Failed to send receipt template:", error)
        alert("Không thể gửi receipt template")
      }
    },
    [handleSendReceipt],
  )

  const containerClass = useMemo(() => {
    const baseClass = "bg-white flex flex-col transition-all duration-300 ease-in-out shrink-0"

    const sizingClass = isOverlay
      ? "fixed top-[var(--header-height)] bottom-0 right-0 z-[9999] w-full max-w-[90vw] sm:max-w-[500px] shadow-2xl border-l border-line"
      : "relative h-full border-l border-line"

    const stateClass = isOverlay
      ? isOpen
        ? "translate-x-0 opacity-100"
        : "translate-x-full opacity-0 pointer-events-none"
      : isOpen
        ? "min-w-[500px] max-w-[500px] opacity-100"
        : "min-w-0 max-w-0 w-0 opacity-0 pointer-events-none border-transparent"

    return clsx(baseClass, sizingClass, stateClass)
  }, [isOpen, isOverlay])

  return (
    <aside className={containerClass} data-state={isOpen ? "open" : "closed"}>
      {isOverlay && (
        <button
          type="button"
          onClick={onClose}
          className={clsx(
            "absolute top-1/2 right-full mr-2 -translate-y-1/2 z-10 flex items-center justify-center w-8 h-8",
            "rounded-full bg-white/80 backdrop-blur-sm shadow-md border border-slate-200",
            "text-slate-600 hover:text-primary hover:bg-white hover:shadow-lg transition-all duration-200",
            !isOpen && "pointer-events-none opacity-0",
          )}
          aria-label="Đóng thông tin hội thoại"
        >
          <RiExpandRightLine className="w-4.5 h-4.5" />
        </button>
      )}
      {conversation ? (
        <>
          {/* Tabs */}
          <div className="flex border-b border-line">
            <button
              onClick={() => setActiveTab("info")}
              className={clsx(
                "flex-1 px-4 pt-3 pb-2.5 text-[0.85rem] font-extrabold transition-colors",
                activeTab === "info"
                  ? "text-primary border-b-2 border-primary bg-primary/5"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50",
              )}
            >
              Thông tin
            </button>
            <button
              onClick={() => setActiveTab("operations")}
              className={clsx(
                "flex-1 px-4 pt-3 pb-2.5 text-[0.85rem] font-extrabold transition-colors",
                "flex items-center justify-center gap-2",
                activeTab === "operations"
                  ? "text-primary border-b-2 border-primary bg-primary/5"
                  : "text-slate-500 hover:text-slate-900 hover:bg-slate-50",
              )}
            >
              <span>Tác nghiệp</span>
              {tasks.length > 0 && (
                <span
                  className={clsx(
                    "px-1.5 py-0.5 text-[0.7rem] font-bold rounded-full min-w-[1.25rem] text-center",
                    activeTab === "operations"
                      ? "bg-primary text-white"
                      : "bg-slate-200 text-slate-700",
                  )}
                >
                  {tasks.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-y-scroll custom-scrollbar-stable">
            <div className="h-full border-r border-line">
              {activeTab === "info" && (
                <div className="flex flex-col h-full">
                  <div className="flex-1">
                    <div className="flex gap-2 items-center p-3 border-b border-line">
                      {/* Action Button - Sync từ Facebook */}
                      <Button
                        onClick={onSync}
                        disabled={loading}
                        variant="outline"
                        size="sm"
                        className="!rounded w-full flex items-center justify-center !font-semibold !text-[0.8rem] !text-slate-700"
                      >
                        {loading ? "Đang đồng bộ..." : "Đồng bộ tin nhắn"}
                      </Button>
                      {/* Reload Metadata Button */}
                      <Button
                        onClick={handleReloadMetadata}
                        disabled={reloadingMetadata || loadingOrders || loadingTasks}
                        variant="outline"
                        size="sm"
                        className="!rounded w-full flex items-center justify-center !font-semibold !text-[0.8rem] !text-slate-700"
                      >
                        {reloadingMetadata || loadingOrders || loadingTasks
                          ? "Đang tải lại..."
                          : "Tải lại dữ liệu"}
                      </Button>
                    </div>

                    <div className="border-b border-line">
                      <ConversationOrdersList
                        orders={orders}
                        loading={loadingOrders}
                        onSendReceipt={handleSendReceiptTemplate}
                      />
                    </div>

                    <ConversationComments
                      comments={comments}
                      loading={loadingComments}
                      currentUserId={currentUser?.id?.toString() || ""}
                      onCreateComment={handleCreateComment}
                      onUpdateComment={handleUpdateComment}
                      onDeleteComment={handleDeleteComment}
                    />
                  </div>
                  <ReferralSection conversation={conversation} metadataAds={metadata?.ads} />
                </div>
              )}

              {activeTab === "operations" && (
                <ConversationTasksList tasks={tasks} orders={orders} loading={loadingTasks} />
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center p-4 text-center">
          <p className="text-slate-500 text-sm">Chưa chọn hội thoại</p>
        </div>
      )}
    </aside>
  )
}
