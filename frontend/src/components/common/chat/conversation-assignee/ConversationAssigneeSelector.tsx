"use client"

import { useConversationsContext } from "@/context/ConversationsContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { useEffect, useRef, useState, useMemo } from "react"
import { LuUserCheck, LuUserX } from "react-icons/lu"

export default function ConversationAssigneeSelector() {
  const { selectedConversation, handleAssignUser, handleUnassignUser, getSettings } =
    useConversationsContext()
  const { currentUser } = useAuthStore()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Lấy users từ selected conversation's channel
  const channelUsers = useMemo(() => {
    if (!selectedConversation?.channelId) return []
    return getSettings(selectedConversation.channelId)?.users || []
  }, [selectedConversation?.channelId, getSettings])

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen])

  const handleAssignToMe = async () => {
    if (!currentUser?.id || !selectedConversation) return
    try {
      await handleAssignUser(selectedConversation.id, String(currentUser.id))
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to assign conversation:", error)
    }
  }

  const handleAssignToUser = async (userId: number) => {
    if (!selectedConversation) return
    try {
      await handleAssignUser(selectedConversation.id, String(userId))
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to assign conversation:", error)
    }
  }

  const handleUnassign = async () => {
    if (!selectedConversation) return
    try {
      await handleUnassignUser(selectedConversation.id)
      setIsOpen(false)
    } catch (error) {
      console.error("Failed to unassign conversation:", error)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-all duration-200 hover:scale-110 active:scale-95"
        title="Phân quyền hội thoại"
      >
        <LuUserCheck size={20} />
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute top-full right-0 mb-2 w-[280px] max-w-[90vw] bg-white border border-line rounded-md shadow-lg z-50">
          <div className="p-3 border-b border-line">
            <div className="text-[0.85rem] font-semibold text-slate-700">Phân quyền hội thoại</div>
          </div>
          <div className="py-2">
            <div className="space-y-1">
              {/* Assign to me */}
              {currentUser?.id && (
                <button
                  type="button"
                  onClick={handleAssignToMe}
                  className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-slate-50 border border-l-0 border-r-0 border-transparent hover:border-slate-200"
                >
                  <LuUserCheck className="w-4 h-4 text-blue-600" />
                  <span className="text-[0.8rem] text-slate-700">Gán cho tôi</span>
                </button>
              )}

              {/* Assign to others */}
              {channelUsers.length > 0 && (
                <>
                  <div className="px-3 py-1 text-[0.75rem] font-semibold text-slate-500 uppercase">
                    Gán cho người khác
                  </div>
                  <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
                    {channelUsers.map((user: { id: number; fullName: string }) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => handleAssignToUser(user.id)}
                        className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-slate-50 border border-l-0 border-r-0 border-transparent hover:border-slate-200"
                      >
                        <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-[0.7rem] font-semibold text-blue-600">
                            {user.fullName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <span className="text-[0.8rem] text-slate-700">{user.fullName}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Unassign */}
              <div className="border-t border-line mt-2 pt-2">
                <button
                  type="button"
                  onClick={handleUnassign}
                  className="w-full text-left flex items-center gap-3 px-3 py-2 transition-all hover:bg-red-50 border border-l-0 border-r-0 border-transparent hover:border-red-200 text-red-600"
                >
                  <LuUserX className="w-4 h-4" />
                  <span className="text-[0.8rem]">Bỏ gán</span>
                </button>
              </div>

              {channelUsers.length === 0 && !currentUser?.id && (
                <div className="px-3 py-2 text-slate-500 text-center text-[0.75rem]">
                  Không có người dùng nào
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
