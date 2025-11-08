"use client"

import { OrderForm, OrderList } from "@/components/common/chat/conversation-order"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  createConversationComment,
  deleteConversationComment,
  getConversationComments,
  updateConversationComment,
  type ConversationComment,
} from "@/features/conversation-comments"
import { FacebookConversation } from "@/features/facebook/types"
import {
  deleteOrder,
  getOrdersByConversationId,
  Order,
  OrderStatus,
  updateOrder,
} from "@/features/orders"
import { useSendReceiptTemplate } from "@/hooks/useSendReceiptTemplate"
import clsx from "clsx"
import { useCallback, useEffect, useState } from "react"
import Button from "../../button/Button"
import { ConversationComments } from "../conversation-comment"
import { RiFacebookBoxFill } from "react-icons/ri";
import { ImFacebook2 } from "react-icons/im";

type TabType = "info" | "orders"

interface Props {
  conversation?: FacebookConversation
  loading?: boolean
  onSync?: () => void
}

export default function ConversationSidebarInfo({ conversation, loading = false, onSync }: Props) {
  const { currentUser } = useAuthStore()
  const [activeTab, setActiveTab] = useState<TabType>("info")
  const [comments, setComments] = useState<ConversationComment[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)

  // Send receipt template hook
  const { handleSendReceipt } = useSendReceiptTemplate({
    conversationId: conversation?.id || 0,
    channelId: conversation?.channelId,
    psid: conversation?.psid || "",
  })

  // Load conversation data khi conversation thay đổi
  useEffect(() => {
    if (!conversation?.id) {
      setComments([])
      setOrders([])
      return
    }

    // Load comments và orders
    loadComments()
    loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id])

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

  const loadOrders = useCallback(async () => {
    if (!conversation?.id) return
    setLoadingOrders(true)
    try {
      const ordersData = await getOrdersByConversationId(conversation.id.toString())
      setOrders(ordersData)
    } catch (error) {
      console.error("Failed to load orders:", error)
    } finally {
      setLoadingOrders(false)
    }
  }, [conversation?.id])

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

  const handleUpdateComment = async (commentId: number, content: string) => {
    try {
      const updated = await updateConversationComment(commentId, { content })
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)))
    } catch (error) {
      console.error("Failed to update comment:", error)
      alert("Không thể cập nhật comment")
    }
  }

  const handleDeleteComment = async (commentId: number) => {
    if (!confirm("Xóa comment này?")) return
    try {
      await deleteConversationComment(commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
    } catch (error) {
      console.error("Failed to delete comment:", error)
      alert("Không thể xóa comment")
    }
  }

  // Handlers cho Orders
  const handleOrderSuccess = useCallback(() => {
    loadOrders()
    setEditingOrder(null)
    setActiveTab("info")
  }, [loadOrders])

  const handleEditOrder = useCallback((order: Order) => {
    setEditingOrder(order)
    setActiveTab("orders")
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingOrder(null)
    setActiveTab("info")
  }, [])

  const handleUpdateOrderStatus = useCallback(async (orderId: string, status: OrderStatus) => {
    try {
      const updated = await updateOrder(orderId, { orderStatus: status })
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
    } catch (error: any) {
      console.error("Failed to update order status:", error)
      alert(error.message || "Không thể cập nhật trạng thái đơn hàng")
    }
  }, [])

  const handleDeleteOrder = useCallback(async (orderId: string) => {
    if (!confirm("Xóa đơn hàng này?")) return
    try {
      await deleteOrder(orderId)
      setOrders((prev) => prev.filter((o) => o.id !== orderId))
    } catch (error: any) {
      console.error("Failed to delete order:", error)
      alert(error.message || "Không thể xóa đơn hàng")
    }
  }, [])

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
              street_1: order.shippingAddress.street1,
              street_2: order.shippingAddress.street2,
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

  const handleCopyReferralAdId = useCallback(async (adId: string) => {
    try {
      await navigator.clipboard.writeText(adId)
    } catch (error) {
      console.error("Failed to copy referral ad id:", error)
      alert("Không thể sao chép mã quảng cáo")
    }
  }, [])

  if (!conversation) {
    return (
      <aside className="min-w-[500px] max-w-[500px] border-l border-line p-4 bg-white text-center">
        <p className="text-slate-500 text-sm">Chưa chọn hội thoại</p>
      </aside>
    )
  }

  return (
    <aside className="min-w-[500px] max-w-[500px] border-l border-line bg-white flex flex-col h-full overflow-hidden">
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
          onClick={() => {
            setActiveTab("orders")
            if (!editingOrder) setEditingOrder(null)
          }}
          className={clsx(
            "flex-1 px-4 pt-3 pb-2.5 text-[0.85rem] font-extrabold transition-colors",
            activeTab === "orders"
              ? "text-primary border-b-2 border-primary bg-primary/5"
              : "text-slate-500 hover:text-slate-900 hover:bg-slate-50",
          )}
        >
          {editingOrder ? `Sửa đơn #${editingOrder.orderNumber}` : "Tạo đơn hàng"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar-stable">
        {activeTab === "info" && (
          <div className="flex flex-col h-full">
            <div className="flex-1">
              <div className="p-3 border-b border-line">
                {/* Action Button - Sync từ Facebook */}
                <Button
                  onClick={onSync}
                  disabled={loading}
                  variant="outline"
                  size="sm"
                  className="w-full flex items-center justify-center !font-semibold !text-[0.8rem] !text-slate-700"
                >
                  {loading ? "Đang đồng bộ..." : "Đồng bộ tin nhắn từ Facebook"}
                </Button>
              </div>

              <div className="border-b border-line">
                <OrderList
                  orders={orders}
                  loading={loadingOrders}
                  onSendReceipt={handleSendReceiptTemplate}
                  onUpdateStatus={handleUpdateOrderStatus}
                  onDelete={handleDeleteOrder}
                  onEdit={handleEditOrder}
                />
              </div>

              <ConversationComments
                comments={comments}
                loading={loadingComments}
                currentUserId={currentUser?.id || 0}
                onCreateComment={handleCreateComment}
                onUpdateComment={handleUpdateComment}
                onDeleteComment={handleDeleteComment}
              />
            </div>
            <div className="p-3 pb-6 border-t border-line">
              {
                conversation.referral && conversation.referral.length > 0 && (
                  <div className="flex items-center gap-2 text-[0.8rem] font-semibold">
                    <ImFacebook2 className="w-4 h-4 text-blue-600" />
                    <div className="flex flex-col gap-2">
                      {conversation.referral.map((referral) => (
                        <button
                          key={referral.adId}
                          type="button"
                          onClick={() => handleCopyReferralAdId(referral.adId)}
                          className="text-left tracking-tight text-slate-700 hover:text-blue-600 transition-colors"
                          title="Sao chép mã quảng cáo"
                        >
                          {referral.adId}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              }
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <OrderForm
            onSuccess={handleOrderSuccess}
            editingOrder={editingOrder}
            onCancelEdit={handleCancelEdit}
          />
        )}
      </div>
    </aside>
  )
}
