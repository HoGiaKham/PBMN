"use client"

import { FacebookConversation } from "@/features/facebook/types"
import { useState, useEffect } from "react"
import { Tag, MessageSquare, Plus, X, Edit2, Check } from "lucide-react"
import {
  getConversationTags,
  createConversationTag,
  deleteConversationTag,
  type ConversationTag,
} from "@/features/conversation-tags"
import {
  getConversationComments,
  createConversationComment,
  updateConversationComment,
  deleteConversationComment,
  type ConversationComment,
} from "@/features/conversation-comments"
import { formatMessageTime } from "@/lib/server"

interface Props {
  conversation?: FacebookConversation
}

const TAG_COLORS = [
  { name: "Blue", hex: "#3B82F6" },
  { name: "Red", hex: "#EF4444" },
  { name: "Green", hex: "#10B981" },
  { name: "Yellow", hex: "#F59E0B" },
  { name: "Purple", hex: "#8B5CF6" },
  { name: "Pink", hex: "#EC4899" },
]

export default function ConversationInfoSidebar({ conversation }: Props) {
  const [tags, setTags] = useState<ConversationTag[]>([])
  const [comments, setComments] = useState<ConversationComment[]>([])
  const [loadingTags, setLoadingTags] = useState(false)
  const [loadingComments, setLoadingComments] = useState(false)

  // Tag form state
  const [showTagForm, setShowTagForm] = useState(false)
  const [newTagName, setNewTagName] = useState("")
  const [newTagColor, setNewTagColor] = useState(TAG_COLORS[0].hex)

  // Comment form state
  const [showCommentForm, setShowCommentForm] = useState(false)
  const [newComment, setNewComment] = useState("")
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [editingCommentText, setEditingCommentText] = useState("")

  // Load tags và comments khi conversation thay đổi
  useEffect(() => {
    if (!conversation?.id) {
      setTags([])
      setComments([])
      return
    }

    const loadData = async () => {
      setLoadingTags(true)
      setLoadingComments(true)

      try {
        const [tagsData, commentsData] = await Promise.all([
          getConversationTags(conversation.id),
          getConversationComments(conversation.id),
        ])
        setTags(tagsData)
        setComments(commentsData)
      } catch (error) {
        console.error("Failed to load tags/comments:", error)
      } finally {
        setLoadingTags(false)
        setLoadingComments(false)
      }
    }

    loadData()
  }, [conversation?.id])

  // Handlers cho Tags
  const handleCreateTag = async () => {
    if (!conversation?.id || !newTagName.trim()) return

    try {
      const tag = await createConversationTag({
        conversationId: conversation.id,
        tagName: newTagName.trim(),
        color: newTagColor,
      })
      setTags((prev) => [...prev, tag])
      setNewTagName("")
      setShowTagForm(false)
    } catch (error) {
      console.error("Failed to create tag:", error)
      alert("Không thể tạo tag")
    }
  }

  const handleDeleteTag = async (tagId: number) => {
    try {
      await deleteConversationTag(tagId)
      setTags((prev) => prev.filter((t) => t.id !== tagId))
    } catch (error) {
      console.error("Failed to delete tag:", error)
      alert("Không thể xóa tag")
    }
  }

  // Handlers cho Comments
  const handleCreateComment = async () => {
    if (!conversation?.id || !newComment.trim()) return

    try {
      const comment = await createConversationComment({
        conversationId: conversation.id,
        content: newComment.trim(),
      })
      setComments((prev) => [...prev, comment])
      setNewComment("")
      setShowCommentForm(false)
    } catch (error) {
      console.error("Failed to create comment:", error)
      alert("Không thể tạo comment")
    }
  }

  const handleUpdateComment = async (commentId: number) => {
    if (!editingCommentText.trim()) return

    try {
      const updated = await updateConversationComment(commentId, {
        content: editingCommentText.trim(),
      })
      setComments((prev) => prev.map((c) => (c.id === commentId ? updated : c)))
      setEditingCommentId(null)
      setEditingCommentText("")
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
        {/* Tags Section */}
        <div className="p-4 border-b border-line">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-slate-600" />
              <h4 className="font-semibold text-sm">Tags</h4>
            </div>
            <button
              onClick={() => setShowTagForm((prev) => !prev)}
              className="p-1 hover:bg-slate-100 rounded transition-colors"
            >
              <Plus className="w-4 h-4 text-slate-600" />
            </button>
          </div>

          {/* Tag form */}
          {showTagForm && (
            <div className="mb-3 p-3 bg-slate-50 rounded-lg space-y-2">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tên tag..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyDown={(e) => e.key === "Enter" && handleCreateTag()}
              />
              <div className="flex gap-2">
                {TAG_COLORS.map((color) => (
                  <button
                    key={color.hex}
                    onClick={() => setNewTagColor(color.hex)}
                    className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color.hex,
                      borderColor: newTagColor === color.hex ? "#1F2937" : color.hex,
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateTag}
                  className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors"
                >
                  Thêm
                </button>
                <button
                  onClick={() => {
                    setShowTagForm(false)
                    setNewTagName("")
                  }}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded hover:bg-slate-300 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Tags list */}
          <div className="flex flex-wrap gap-2">
            {loadingTags ? (
              <p className="text-xs text-slate-400">Đang tải...</p>
            ) : tags.length > 0 ? (
              tags.map((tag) => (
                <div
                  key={tag.id}
                  className="group flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white transition-all hover:shadow-md"
                  style={{ backgroundColor: tag.color || "#64748B" }}
                >
                  <span>{tag.tagName}</span>
                  <button
                    onClick={() => handleDeleteTag(tag.id)}
                    className="opacity-0 group-hover:opacity-100 hover:scale-110 transition-all"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">Chưa có tag</p>
            )}
          </div>
        </div>

        {/* Comments Section */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-slate-600" />
              <h4 className="font-semibold text-sm">Ghi chú</h4>
            </div>
            <button
              onClick={() => setShowCommentForm((prev) => !prev)}
              className="p-1 hover:bg-slate-100 rounded transition-colors"
            >
              <Plus className="w-4 h-4 text-slate-600" />
            </button>
          </div>

          {/* Comment form */}
          {showCommentForm && (
            <div className="mb-3 p-3 bg-slate-50 rounded-lg space-y-2">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Nhập ghi chú..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCreateComment}
                  className="flex-1 px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition-colors"
                >
                  Thêm
                </button>
                <button
                  onClick={() => {
                    setShowCommentForm(false)
                    setNewComment("")
                  }}
                  className="px-3 py-1.5 bg-slate-200 text-slate-700 text-xs font-medium rounded hover:bg-slate-300 transition-colors"
                >
                  Hủy
                </button>
              </div>
            </div>
          )}

          {/* Comments list */}
          <div className="space-y-3">
            {loadingComments ? (
              <p className="text-xs text-slate-400">Đang tải...</p>
            ) : comments.length > 0 ? (
              comments.map((comment) => (
                <div key={comment.id} className="p-3 bg-slate-50 rounded-lg">
                  {editingCommentId === comment.id ? (
                    // Edit mode
                    <div className="space-y-2">
                      <textarea
                        value={editingCommentText}
                        onChange={(e) => setEditingCommentText(e.target.value)}
                        className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        rows={3}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateComment(comment.id)}
                          className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                        >
                          <Check className="w-3 h-3" />
                          Lưu
                        </button>
                        <button
                          onClick={() => {
                            setEditingCommentId(null)
                            setEditingCommentText("")
                          }}
                          className="px-2 py-1 bg-slate-200 text-slate-700 text-xs rounded hover:bg-slate-300"
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  ) : (
                    // View mode
                    <>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap mb-2">
                        {comment.content}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="text-[10px] text-slate-500">
                          <span className="font-medium">{comment.creator.fullName || comment.creator.username}</span>
                          {" • "}
                          <span>{formatMessageTime(comment.createdAt)}</span>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setEditingCommentId(comment.id)
                              setEditingCommentText(comment.content)
                            }}
                            className="p-1 hover:bg-slate-200 rounded transition-colors"
                          >
                            <Edit2 className="w-3 h-3 text-slate-500" />
                          </button>
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="p-1 hover:bg-red-100 rounded transition-colors"
                          >
                            <X className="w-3 h-3 text-red-500" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400">Chưa có ghi chú</p>
            )}
          </div>
        </div>
      </div>
    </aside>
  )
}
