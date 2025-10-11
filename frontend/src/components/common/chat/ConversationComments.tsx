"use client"

import { MessageSquare, Plus, Edit2, Check, X } from "lucide-react"
import { ConversationComment } from "@/features/conversation-comments"
import { formatMessageTime } from "@/lib/server"
import { useState } from "react"

interface ConversationCommentsProps {
  comments: ConversationComment[]
  loading: boolean
  onCreateComment: (content: string) => Promise<void>
  onUpdateComment: (commentId: number, content: string) => Promise<void>
  onDeleteComment: (commentId: number) => Promise<void>
}

export default function ConversationComments({
  comments,
  loading,
  onCreateComment,
  onUpdateComment,
  onDeleteComment,
}: ConversationCommentsProps) {
  const [showCommentForm, setShowCommentForm] = useState(false)
  const [newComment, setNewComment] = useState("")
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [editingCommentText, setEditingCommentText] = useState("")

  const handleCreate = async () => {
    if (!newComment.trim()) return
    await onCreateComment(newComment.trim())
    setNewComment("")
    setShowCommentForm(false)
  }

  const handleUpdate = async (commentId: number) => {
    if (!editingCommentText.trim()) return
    await onUpdateComment(commentId, editingCommentText.trim())
    setEditingCommentId(null)
    setEditingCommentText("")
  }

  return (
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
              onClick={handleCreate}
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
        {loading ? (
          <p className="text-xs text-slate-400">Đang tải...</p>
        ) : comments.length > 0 ? (
          comments.map((comment) => (
            <div key={comment.id} className="p-3 bg-slate-50 rounded-lg">
              {editingCommentId === comment.id ? (
                <div className="space-y-2">
                  <textarea
                    value={editingCommentText}
                    onChange={(e) => setEditingCommentText(e.target.value)}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdate(comment.id)}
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
                        onClick={() => onDeleteComment(comment.id)}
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
  )
}

