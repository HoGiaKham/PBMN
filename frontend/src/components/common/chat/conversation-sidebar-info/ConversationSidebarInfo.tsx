"use client"

import { ConversationOrderForm } from "@/components/common/order-form"
import OrderList from "@/components/common/chat/conversation-order/OrderList"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import {
  createConversationComment,
  deleteConversationComment,
  getConversationComments,
  updateConversationComment,
  type ConversationComment,
} from "@/features/conversation-comments"
import { FacebookConversation } from "@/features/conversation/types"
import {
  deleteOrder,
  getOrdersByConversationId,
  Order,
  OrderStatus,
  updateOrder,
} from "@/features/orders"
import { useSendReceiptTemplate } from "@/hooks/useSendReceiptTemplate"
import clsx from "clsx"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import { getAllProducts } from "@/features/products"
import { flattenPhoneNumberVariants } from "@/lib/shared/types/phone-number-variants.type"
import Button from "../../button/Button"
import { ConversationComments } from "../conversation-comment"
import { ImFacebook2 } from "react-icons/im"
import { RiExpandRightLine } from "react-icons/ri"

type TabType = "info" | "orders"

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
  const [loadingComments, setLoadingComments] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [editingOrder, setEditingOrder] = useState<Order | null>(null)

  // Fetch products for order form
  const { data: productsData } = useQuery({
    queryKey: ["products", "all-for-conversation-order"],
    queryFn: () => getAllProducts({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  // Format products for ConversationOrderForm
  const availableProducts = useMemo(() => {
    if (!productsData?.data) return []
    return productsData.data.map((product) => ({
      id: product.id,
      name: product.name,
      price: product.price,
      unit: product.unit || undefined,
      category: product.category ? { name: product.category.name } : undefined,
      weight: product.weight ?? undefined,
      length: product.length ?? undefined,
      width: product.width ?? undefined,
      height: product.height ?? undefined,
    }))
  }, [productsData])

  // Get phone numbers from conversation
  const phoneNumbers = useMemo(() => {
    if (!conversation?.phoneNumbers) return []
    return flattenPhoneNumberVariants(conversation.phoneNumbers)
  }, [conversation?.phoneNumbers])

  // Send receipt template hook
  const { handleSendReceipt } = useSendReceiptTemplate({
    conversationId: conversation?.id,
    channelId: conversation?.channelId,
    psid: conversation?.psid || "",
  })

  // useEffect(() => {
  //   if (isOverlay && conversation?.id) {
  //     onClose()
  //   }
  // }, [conversation?.id, isOverlay, onClose])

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

  const handleCopyReferralAdId = useCallback(async (adId: string) => {
    try {
      await navigator.clipboard.writeText(adId)
    } catch (error) {
      console.error("Failed to copy referral ad id:", error)
      alert("Không thể sao chép mã quảng cáo")
    }
  }, [])

  const containerClass = useMemo(() => {
    const baseClass =
      "bg-white flex flex-col transition-all duration-300 ease-in-out flex-shrink-0"

    const sizingClass = isOverlay
      ? "fixed top-[var(--header-height)] bottom-0 right-0 z-[9999] w-full max-w-[500px] shadow-2xl border-l border-line"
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
    <aside
      className={containerClass}
      data-state={isOpen ? "open" : "closed"}
    >
      {isOverlay && (
        <button
          type="button"
          onClick={onClose}
          className={clsx(
            "absolute top-1/2 right-full mr-2 -translate-y-1/2 z-10 flex items-center justify-center w-8 h-8",
            "rounded-full bg-white/80 backdrop-blur-sm shadow-md border border-slate-200",
            "text-slate-600 hover:text-primary hover:bg-white hover:shadow-lg transition-all duration-200",
            !isOpen && "pointer-events-none opacity-0"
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
                    currentUserId={currentUser?.id?.toString() || ""}
                    onCreateComment={handleCreateComment}
                    onUpdateComment={handleUpdateComment}
                    onDeleteComment={handleDeleteComment}
                  />
                </div>
                <div className="p-3 border-t border-line">
                  {conversation.referral && conversation.referral.length > 0 && (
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
                  )}
                </div>
              </div>
            )}

            {activeTab === "orders" && (
              <ConversationOrderForm
                conversationId={conversation.id}
                sourcePlatformId={conversation.psid}
                channelId={conversation.channelId}
                providerId={conversation.channelId}
                phoneNumbers={phoneNumbers}
                initialName={conversation.userName || ""}
                order={editingOrder || undefined}
                availableProducts={availableProducts}
                onSuccess={handleOrderSuccess}
                onCancelEdit={handleCancelEdit}
              />
            )}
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
