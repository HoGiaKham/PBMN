"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { useState, useEffect } from "react"
import {
  getConversationTags,
  assignTag,
  unassignTag,
  type Tag,
} from "@/features/conversation-tags"
import {
  getConversationComments,
  createConversationComment,
  updateConversationComment,
  deleteConversationComment,
  type ConversationComment,
} from "@/features/conversation-comments"
import {
  getConversationOrders,
  createConversationOrder,
  updateConversationOrder,
  deleteConversationOrder,
  type ConversationOrder,
} from "@/features/conversation-orders"
import { useChatPageContext } from "@/context/ChatPageContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import IconButton from "@/components/common/button/IconButton"
import { RefreshCcw } from "lucide-react"
import TagManagementModal from "./TagManagementModal"
import ConversationTagsSelector from "./ConversationTagsSelector"
import ConversationComments from "./ConversationComments"
import ConversationOrders from "./ConversationOrders"

interface Props {
  conversation?: FacebookConversation
  loading?: boolean
  onSync?: () => void
  onReload?: () => void
}

export default function ConversationInfoSidebar({ 
  conversation, 
  loading = false, 
  onSync, 
  onReload 
}: Props) {
  const { updateConversationWithTags, allTags, refreshTags } = useChatPageContext()
  const { currentUser } = useAuthStore()
  const [assignedTags, setAssignedTags] = useState<Tag[]>(conversation?.tags || [])
  const [comments, setComments] = useState<ConversationComment[]>([])
  const [orders, setOrders] = useState<ConversationOrder[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [loadingOrders, setLoadingOrders] = useState(false)
  const [showTagManagementModal, setShowTagManagementModal] = useState(false)


  // Load conversation data khi conversation thay đổi
  useEffect(() => {
    if (!conversation?.id) {
      setAssignedTags([])
      setComments([])
      setOrders([])
      return
    }

    // Set tags từ conversation prop (đã được populate từ backend)
    setAssignedTags(conversation.tags || [])

    // Load comments và orders
    loadComments()
    loadOrders()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id, conversation?.tags])

  const loadConversationTags = async () => {
    if (!conversation?.id) return
    try {
      const tags = await getConversationTags(conversation.id)
      setAssignedTags(tags)
    } catch (error) {
      console.error("Failed to load conversation tags:", error)
    }
  }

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

  const loadOrders = async () => {
    if (!conversation?.id) return
    setLoadingOrders(true)
    try {
      const ordersData = await getConversationOrders(conversation.id.toString())
      setOrders(ordersData)
    } catch (error) {
      console.error("Failed to load orders:", error)
    } finally {
      setLoadingOrders(false)
    }
  }

  // Handlers cho Tags
  const handleAssignTag = async (tagId: number) => {
    if (!conversation?.id) return

    try {
      const assignedTag = await assignTag({
        conversationId: conversation.id,
        tagId,
      })
      // Cập nhật state local ngay lập tức
      const newTags = [...assignedTags, assignedTag]
      setAssignedTags(newTags)

      // Update conversation trong context
      updateConversationWithTags({ ...conversation, tags: newTags })
    } catch (error: any) {
      console.error("Failed to assign tag:", error)
      alert(error.message || "Không thể gắn tag")
    }
  }

  const handleUnassignTag = async (tagId: number) => {
    if (!conversation?.id) return

    try {
      await unassignTag(conversation.id, tagId)
      const newTags = assignedTags.filter((t) => t.id !== tagId)
      setAssignedTags(newTags)

      // Update conversation trong context
      updateConversationWithTags({ ...conversation, tags: newTags })
    } catch (error) {
      console.error("Failed to unassign tag:", error)
      alert("Không thể gỡ tag")
    }
  }

  const handleTagsChanged = () => {
    refreshTags()
    loadConversationTags()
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
  const handleCreateOrder = async (data: Partial<ConversationOrder>) => {
    if (!conversation?.id) return
    try {
      const order = await createConversationOrder({
        conversationId: conversation.id.toString(),
        psid: conversation.psid,
        customerName: data.customerName || "",
        customerId: data.customerId || conversation.psid,
        phone: data.phone || "",
        address: data.address || "",
        totalAmount: data.totalAmount || 0,
        discount: data.discount,
        shippingFee: data.shippingFee,
        notes: data.notes,
        customerNote: data.customerNote,
      })
      setOrders((prev) => [...prev, order])
    } catch (error) {
      console.error("Failed to create order:", error)
      alert("Không thể tạo đơn hàng")
    }
  }

  const handleUpdateOrder = async (orderId: number, data: Partial<ConversationOrder>) => {
    try {
      const updated = await updateConversationOrder(orderId, data)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
    } catch (error) {
      console.error("Failed to update order:", error)
      alert("Không thể cập nhật đơn hàng")
    }
  }

  const handleDeleteOrder = async (orderId: number) => {
    if (!confirm("Xóa đơn hàng này?")) return
    try {
      await deleteConversationOrder(orderId)
      setOrders((prev) => prev.filter((o) => o.id !== orderId))
    } catch (error) {
      console.error("Failed to delete order:", error)
      alert("Không thể xóa đơn hàng")
    }
  }

  if (!conversation) {
    return (
      <aside className="min-w-[400px] max-w-[400px] border-l border-line p-4 bg-white">
        <p className="text-slate-500 text-sm">Chưa chọn hội thoại</p>
      </aside>
    )
  }

  return (
    <aside className="min-w-[400px] max-w-[400px] border-l border-line bg-white flex flex-col h-full overflow-hidden">
      {/* Header with Buttons */}
      <div className="p-4 border-b border-line">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-base">Thông tin hội thoại</h3>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <IconButton onClick={onReload} disabled={loading} variant="outline" size="sm">
            <RefreshCcw size={15} />
            Tải lại dữ liệu
          </IconButton>
          <IconButton onClick={onSync} disabled={loading} variant="primary" size="sm">
            <RefreshCcw size={15} />
            {loading ? "Đang đồng bộ..." : "Đồng bộ tin nhắn Facebook"}
          </IconButton>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        <ConversationTagsSelector
          allTags={allTags}
          assignedTags={assignedTags}
          onAssignTag={handleAssignTag}
          onUnassignTag={handleUnassignTag}
          onOpenManagement={() => setShowTagManagementModal(true)}
        />

        <ConversationComments
          comments={comments}
          loading={loadingComments}
          currentUserId={currentUser?.id || 0}
          onCreateComment={handleCreateComment}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
        />

        <ConversationOrders
          orders={orders}
          loading={loadingOrders}
          currentUserId={currentUser?.id || 0}
          conversationId={conversation.id.toString()}
          psid={conversation.psid}
          onCreateOrder={handleCreateOrder}
          onUpdateOrder={handleUpdateOrder}
          onDeleteOrder={handleDeleteOrder}
        />
      </div>

      <TagManagementModal
        isOpen={showTagManagementModal}
        onClose={() => setShowTagManagementModal(false)}
        onTagsChanged={handleTagsChanged}
      />
    </aside>
  )
}
