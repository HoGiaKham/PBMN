"use client"

import type { ConversationComment } from "@/features/conversation-comments"
import { formatMessageTime } from "@/lib/server"
import { LuCheck as Check, LuX as X } from "react-icons/lu"
import { useState } from "react"
import Button from "../../button/Button"
import { BaseTextarea } from "../../form"
import { FaEdit } from "react-icons/fa"

interface ConversationCommentsProps {
  comments: ConversationComment[]
  loading: boolean
  currentUserId: string
  onCreateComment: (content: string) => Promise<void>
  onUpdateComment: (commentId: string, content: string) => Promise<void>
  onDeleteComment: (commentId: string) => Promise<void>
}

export default function ConversationComments({
  comments,
  loading,
  currentUserId,
  onCreateComment,
  onUpdateComment,
  onDeleteComment,
}: ConversationCommentsProps) {
  const [newComment, setNewComment] = useState("")
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentText, setEditingCommentText] = useState("")

  const handleCreate = async () => {
    if (!newComment.trim()) return
    await onCreateComment(newComment.trim())
    setNewComment("")
  }

  const handleUpdate = async (commentId: string) => {
    if (!editingCommentText.trim()) return
    await onUpdateComment(commentId, editingCommentText.trim())
    setEditingCommentId(null)
    setEditingCommentText("")
  }

  return (
    <div className="p-3">
      <div className="flex items-center gap-2 mb-3">
        <h4 className="font-semibold text-sm">Ghi chú</h4>
      </div>

      {/* Comment form - always visible */}
      <div className="mb-3 space-y-2">
        <BaseTextarea
          value={newComment}
          onChange={(e) => setNewComment(e)}
          placeholder="Nhập ghi chú..."
          rows={3}
        />
        <Button
          variant="primary"
          size="sm"
          onClick={handleCreate}
          disabled={!newComment.trim()}
          className="w-full flex items-center justify-center"
        >
          Thêm
        </Button>
      </div>

      {/* Comments list */}
      <div className="space-y-3 max-h-[300px] overflow-auto custom-scrollbar">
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
                      type="button"
                      onClick={() => handleUpdate(comment.id)}
                      className="flex items-center gap-1 px-2 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700"
                    >
                      <Check className="w-3 h-3" />
                      Lưu
                    </button>
                    <button
                      type="button"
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
                      <span className="font-medium">
                        {comment.creator?.fullName || comment.creator?.username}
                      </span>
                      {" • "}
                      <span>{formatMessageTime(comment.createdAt)}</span>
                    </div>
                    {comment.createdBy === currentUserId && (
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCommentId(comment.id)
                            setEditingCommentText(comment.content)
                          }}
                          className="p-1 hover:bg-slate-200 rounded transition-colors"
                        >
                          <FaEdit className="w-3 h-3 text-slate-500" />
                        </button>
                        <button
                          onClick={() => onDeleteComment(comment.id)}
                          className="p-1 hover:bg-red-100 rounded transition-colors"
                        >
                          <X className="w-3 h-3 text-red-500" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-400 text-center">Chưa có ghi chú</p>
        )}
      </div>
    </div>
  )
}
