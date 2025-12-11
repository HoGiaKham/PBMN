"use client"

import IconButton from "@/components/common/button/IconButton"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import type { Channel } from "@/features/channel/types"
import {
  createTag,
  deleteTag,
  getTagsByChannelId,
  updateTag,
  type Tag,
} from "@/features/conversation-tags"
import { useEffect, useState } from "react"
import { LuPlus as Plus, LuRotateCcw as RotateCcw, LuTrash2 as Trash2 } from "react-icons/lu"
import TagRow from "./TagRow"
import TagTableHeader from "./TagTableHeader"

interface Props {
  channel: Channel
}

type TagRowType = Tag & { isNew?: boolean }

const DEFAULT_COLOR = "#1E40AF"

export default function TagsTab({ channel }: Props) {
  const [tags, setTags] = useState<TagRowType[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set<string>())
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState("")

  // Load tags
  useEffect(() => {
    loadTags()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel.id])

  const loadTags = async () => {
    setLoading(true)
    try {
      const data = await getTagsByChannelId(channel.id)
      setTags(data)
      setSelectedIds(new Set<string>())
      setSearchQuery("")
    } catch (error) {
      console.error("Failed to load tags:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể tải danh sách tag",
      })
    } finally {
      setLoading(false)
    }
  }

  // Filtered tags
  const filteredTags = tags.filter((tag) =>
    tag.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  // Toggle select
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  // Toggle all
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredTags.length && filteredTags.length > 0) {
      setSelectedIds(new Set<string>())
    } else {
      setSelectedIds(new Set(filteredTags.filter((t) => !t.isNew).map((t) => String(t.id))))
    }
  }

  // Add new row
  const handleAddRow = () => {
    const tempId = `temp-${Date.now()}`
    const newTag: TagRowType = {
      id: tempId,
      name: "",
      color: DEFAULT_COLOR,
      channelId: channel.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      globalKey: "",
      isNew: true,
    }
    setTags((prev) => [newTag, ...prev])
    setEditingId(tempId)
    setEditingName("")
  }

  // Save tag (auto-save on blur/enter)
  const handleSave = async (tag: TagRowType) => {
    if (!editingName.trim()) {
      return
    }

    try {
      if (tag.isNew) {
        const created = await createTag({
          name: editingName.trim(),
          color: tag.color,
          channelId: channel.id,
        })
        setTags((prev) => prev.map((t) => (t.id === tag.id ? created : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: `Thẻ "${created.name}" đã được tạo`,
        })
      } else {
        const updated = await updateTag(tag.id, {
          name: editingName.trim(),
          color: tag.color,
        })
        setTags((prev) => prev.map((t) => (t.id === tag.id ? updated : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: `Thẻ "${updated.name}" đã được cập nhật`,
        })
      }
      setEditingId(null)
      setEditingName("")
    } catch (error: any) {
      console.error("Failed to save tag:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể lưu thẻ",
      })
    }
  }

  // Delete single tag
  const handleDelete = async (tag: TagRowType) => {
    if (tag.isNew) {
      setTags((prev) => prev.filter((t) => t.id !== tag.id))
      if (editingId === tag.id) {
        setEditingId(null)
        setEditingName("")
      }
      return
    }

    if (!confirm(`Xóa thẻ "${tag.name}"?`)) return

    try {
      await deleteTag(tag.id)
      setTags((prev) => prev.filter((t) => t.id !== tag.id))
      selectedIds.delete(String(tag.id))
      setSelectedIds(new Set(selectedIds))
      showToast({
        status: "success",
        title: "Thành công",
        content: `Thẻ "${tag.name}" đã được xóa`,
      })
    } catch (error) {
      console.error("Failed to delete tag:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể xóa thẻ",
      })
    }
  }

  // Delete selected
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`Xóa ${selectedIds.size} tag đã chọn?`)) return

    try {
      const idsToDelete = Array.from(selectedIds)
      await Promise.all(idsToDelete.map((id) => deleteTag(id)))
      setTags((prev) => prev.filter((t) => !selectedIds.has(String(t.id))))
      setSelectedIds(new Set<string>())
      showToast({
        status: "success",
        title: "Thành công",
        content: `Đã xóa ${idsToDelete.length} tag`,
      })
    } catch (error) {
      console.error("Failed to delete tags:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể xóa các thẻ",
      })
    }
  }

  // Start editing
  const startEdit = (tag: TagRowType) => {
    setEditingId(tag.id)
    setEditingName(tag.name)
  }

  // Update color
  const handleColorChange = async (tag: TagRowType, newColor: string) => {
    try {
      if (tag.isNew) {
        setTags((prev) => prev.map((t) => (t.id === tag.id ? { ...t, color: newColor } : t)))
      } else {
        const updated = await updateTag(tag.id, {
          name: tag.name,
          color: newColor,
        })
        setTags((prev) => prev.map((t) => (t.id === tag.id ? updated : t)))
        showToast({
          status: "success",
          title: "Thành công",
          content: "Đã cập nhật màu thẻ",
        })
      }
    } catch (error: any) {
      console.error("Failed to update color:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật màu",
      })
    }
  }

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div>
        <h1 className="text-base font-bold text-slate-800">Thẻ hội thoại</h1>
        <p className="text-[0.8rem] text-slate-500 mt-1">
          Quản lý tags cho trang {channel.providerName}
        </p>
      </div>

      <div className="bg-white rounded-lg border border-line p-3">
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            {/* Search */}
            <SearchInput
              className="w-[400px]"
              placeholder="Tìm kiếm tag theo tên..."
              onChange={(value) => setSearchQuery(value)}
              debounceDelay={300}
            />
            <SingleIconButton
              tabIndex={-1}
              type="button"
              variant="primary"
              onClick={loadTags}
              icon={<RotateCcw size={17} />}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <IconButton variant="danger" size="sm" onClick={handleDeleteSelected}>
                <Trash2 size={14} />
                <span className="text-white font-semibold">Xóa {selectedIds.size} thẻ</span>
              </IconButton>
            )}
            <IconButton onClick={handleAddRow} variant="primary" size="sm">
              <Plus size={14} />
              <span className="text-white font-semibold">Thêm thẻ</span>
            </IconButton>
          </div>
        </div>

        {/* Table */}
        <div
          className="overflow-y-scroll custom-scrollbar border border-line rounded-md"
          style={{ maxHeight: "calc(100vh - 320px)" }}
        >
          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block w-6 h-6 border-4 border-slate-200 border-t-primary rounded-full animate-spin mb-2"></div>
              <p className="text-sm text-slate-500">Đang tải...</p>
            </div>
          ) : filteredTags.length === 0 && searchQuery ? (
            <div className="text-center py-8">
              <p className="text-sm text-slate-500">Không tìm thấy tag nào</p>
            </div>
          ) : filteredTags.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-slate-100 flex items-center justify-center">
                <Plus className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500 font-medium">Chưa có thẻ nào</p>
              <p className="text-xs text-slate-400 mt-1">Nhấn &quot;Thêm Thẻ&quot; để bắt đầu!</p>
            </div>
          ) : (
            <table className="w-full border-r border-line">
              <TagTableHeader
                allSelected={
                  selectedIds.size === filteredTags.filter((t) => !t.isNew).length &&
                  filteredTags.length > 0
                }
                hasItems={filteredTags.length > 0}
                onToggleAll={toggleSelectAll}
              />
              <tbody className="divide-y divide-slate-200">
                {filteredTags.map((tag, index) => (
                  <TagRow
                    key={tag.id}
                    tag={tag}
                    index={index}
                    isSelected={selectedIds.has(String(tag.id))}
                    isEditing={editingId === tag.id}
                    editingName={editingName}
                    onToggleSelect={toggleSelect}
                    onStartEdit={startEdit}
                    onEditNameChange={setEditingName}
                    onSave={handleSave}
                    onDelete={handleDelete}
                    onColorChange={handleColorChange}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
