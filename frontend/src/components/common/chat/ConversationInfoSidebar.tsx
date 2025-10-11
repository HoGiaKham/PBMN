"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { useState, useEffect } from "react"
import {
  getAllTags,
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
import { useChatPageContext } from "@/context/ChatPageContext"
import TagManagementModal from "./TagManagementModal"
import ConversationTagsSelector from "./ConversationTagsSelector"
import ConversationComments from "./ConversationComments"

interface Props {
  conversation?: FacebookConversation
}

export default function ConversationInfoSidebar({ conversation }: Props) {
  const { updateConversationWithTags } = useChatPageContext()
  const [assignedTags, setAssignedTags] = useState<Tag[]>(conversation?.tags || [])
  const [allTags, setAllTags] = useState<Tag[]>([])
  const [comments, setComments] = useState<ConversationComment[]>([])
  const [loadingComments, setLoadingComments] = useState(false)
  const [showTagManagementModal, setShowTagManagementModal] = useState(false)

  // Load all tags
  useEffect(() => {
    loadAllTags()
  }, [])

  // Load conversation data khi conversation thay đổi
  useEffect(() => {
    if (!conversation?.id) {
      setAssignedTags([])
      setComments([])
      return
    }

    // Set tags từ conversation prop (đã được populate từ backend)
    setAssignedTags(conversation.tags || [])

    // Load comments
    loadComments()
  }, [conversation?.id, conversation?.tags])

  const loadAllTags = async () => {
    try {
      const tags = await getAllTags()
      setAllTags(tags)
    } catch (error) {
      console.error("Failed to load all tags:", error)
    }
  }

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
    loadAllTags()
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

  if (!conversation) {
    return (
      <aside className="border-l border-line p-4 bg-white">
        <p className="text-slate-500 text-sm">Chưa chọn hội thoại</p>
      </aside>
    )
  }

  return (
    <aside className="border-l border-line bg-white flex flex-col h-full overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-line">
        <h3 className="font-bold text-base">Thông tin hội thoại</h3>
        <p className="text-xs text-slate-500 mt-1">{conversation.userName}</p>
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
          onCreateComment={handleCreateComment}
          onUpdateComment={handleUpdateComment}
          onDeleteComment={handleDeleteComment}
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
