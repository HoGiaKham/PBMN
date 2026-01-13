"use client"

import type { Tag } from "@/features/conversation-tags"
import { useConversationsContext } from "@/context/ConversationsContext"
import clsx from "clsx"
import { useState, useMemo, useRef, useEffect } from "react"
import { LuTag as TagIcon } from "react-icons/lu"

export default function ConversationTagsSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const { selectedConversation, handleAssignTag, handleUnassignTag, getSettings } =
    useConversationsContext()
  const containerRef = useRef<HTMLDivElement>(null)
  const [gridColsClass, setGridColsClass] = useState("grid-cols-6 xl:grid-cols-8")

  const channelTags = useMemo(() => {
    if (!selectedConversation?.channelId) return []
    const settings = getSettings(selectedConversation.channelId)
    return settings?.tags || []
  }, [selectedConversation?.channelId, getSettings])

  // Lấy assigned tags từ selected conversation
  const assignedTags = useMemo(() => {
    return selectedConversation?.tags || []
  }, [selectedConversation])

  // Chỉ enable nếu có selected conversation
  const isEnabled = !!selectedConversation

  const isTagAssigned = (tagId: string) => assignedTags.some((t) => String(t.id) === tagId)

  // Tính toán số columns dựa trên width thực tế của container
  useEffect(() => {
    if (!isOpen || !containerRef.current) return

    const updateGridCols = () => {
      if (!containerRef.current) return
      const width = containerRef.current.offsetWidth
      // Breakpoints dựa trên width thực tế của panel
      // Panel thường có width cố định (500px từ parent), nhưng khi sidebar mở thì nhỏ hơn
      if (width >= 480) {
        // Panel rộng - dùng nhiều columns
        setGridColsClass("grid-cols-6 xl:grid-cols-7")
      } else {
        // Panel hẹp - dùng ít columns hơn
        setGridColsClass("grid-cols-5 xl:grid-cols-6")
      }
    }

    // Đợi DOM render xong rồi mới đo width
    requestAnimationFrame(() => {
      updateGridCols()
    })

    // ResizeObserver để theo dõi thay đổi width
    const resizeObserver = new ResizeObserver(() => {
      updateGridCols()
    })

    resizeObserver.observe(containerRef.current)

    // Window resize fallback
    window.addEventListener("resize", updateGridCols)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener("resize", updateGridCols)
    }
  }, [isOpen])

  const toggleTag = async (tag: Tag) => {
    if (!selectedConversation) return

    const tagId = String(tag.id)
    if (isTagAssigned(tagId)) {
      await handleUnassignTag(selectedConversation.id, tagId)
    } else {
      await handleAssignTag(selectedConversation.id, tagId)
    }
  }

  return (
    <div className="">
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          "absolute z-[1] right-2 sm:right-3 xl:right-4 bottom-full min-w-max flex items-center justify-between px-3 py-2 rounded-t-lg transition-all",
          "bg-white border border-line border-b-0 text-slate-700 hover:bg-slate-100",
        )}
      >
        <div className="flex items-center gap-2">
          <TagIcon className="w-4 h-4" />
          <span className="text-xs font-semibold">Gắn nhãn hội thoại</span>
        </div>
      </button>

      {/* Tags Panel - Only show when open */}
      {isOpen && (
        <div
          ref={containerRef}
          className="relative space-y-3 bg-white p-3 border border-line border-b-0 rounded-tl-lg"
        >
          {/* Tags list */}
          <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
            {channelTags.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">Chưa có tag</p>
            ) : (
              <div className={clsx("grid gap-1", gridColsClass)}>
                {channelTags.map((tag) => {
                  const assigned = isTagAssigned(tag.id)
                  // Convert color to rgba để có thể điều chỉnh opacity
                  const colorHex = tag.color
                  const r = parseInt(colorHex.slice(1, 3), 16)
                  const g = parseInt(colorHex.slice(3, 5), 16)
                  const b = parseInt(colorHex.slice(5, 7), 16)

                  return (
                    <label
                      key={tag.id}
                      className={clsx(
                        "flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:opacity-90 transition-all rounded",
                        !isEnabled && "opacity-50 cursor-not-allowed",
                      )}
                      style={{
                        backgroundColor: assigned ? tag.color : `rgba(${r}, ${g}, ${b}, 0.3)`,
                      }}
                      onClick={(e) => {
                        if (!isEnabled) {
                          e.preventDefault()
                          return
                        }
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={assigned}
                        onChange={() => toggleTag(tag)}
                        disabled={!isEnabled}
                        className="sr-only"
                      />
                      <span
                        className={clsx(
                          "text-[0.725rem] font-semibold flex-1 line-clamp-1 text-left",
                          assigned ? "text-white" : "text-slate-700",
                        )}
                      >
                        {tag.name}
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
