"use client"

import { Channel } from "@/features/channel/types"
import { createTag, deleteTag, getTagsByChannelId, updateTag, type Tag } from "@/features/conversation-tags"
import { showToast } from "@/components/common/ToastMessage"
import clsx from "clsx"
import {
  LuPlus as Plus,
  LuSave as Save,
  LuSearch as Search,
  LuTrash2 as Trash2,
  LuRotateCcw as RotateCcw,
} from "react-icons/lu"
import { useEffect, useRef, useState } from "react"
import Button from "@/components/common/button/Button"
import SingleIconButton from "@/components/common/button/SingleIconButton"

interface Props {
  channel: Channel
}

const TAG_COLORS = [
  { name: "Blue", hex: "#1E40AF" },
  { name: "Red", hex: "#B91C1C" },
  { name: "Green", hex: "#15803D" },
  { name: "Yellow", hex: "#A16207" },
  { name: "Purple", hex: "#6D28D9" },
  { name: "Pink", hex: "#BE185D" },
  { name: "Indigo", hex: "#4338CA" },
  { name: "Orange", hex: "#C2410C" },
  { name: "Teal", hex: "#0F766E" },
  { name: "Cyan", hex: "#0E7490" },
]

type TagRow = Tag & { isNew?: boolean }

export default function TagsTab({ channel }: Props) {
  const [tags, setTags] = useState<TagRow[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState("")
  const [colorDropdownId, setColorDropdownId] = useState<number | null>(null)
  const editInputRef = useRef<HTMLInputElement>(null)

  // Load tags
  useEffect(() => {
    loadTags()
  }, [channel.id])

  const loadTags = async () => {
    setLoading(true)
    try {
      const data = await getTagsByChannelId(channel.id)
      setTags(data)
      setSelectedIds(new Set())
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
  const toggleSelect = (id: number) => {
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
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredTags.filter((t) => !t.isNew).map((t) => t.id)))
    }
  }

  // Add new row
  const handleAddRow = () => {
    const tempId = -Date.now()
    const newTag: TagRow = {
      id: tempId,
      name: "",
      color: TAG_COLORS[0].hex,
      channelId: channel.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isNew: true,
    }
    setTags((prev) => [newTag, ...prev])
    setEditingId(tempId)
    setEditingName("")
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  // Save tag
  const handleSave = async (tag: TagRow) => {
    if (!editingName.trim()) {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Tên tag không được để trống",
      })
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
          content: `Tag "${created.name}" đã được tạo`,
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
          content: `Tag "${updated.name}" đã được cập nhật`,
        })
      }
      setEditingId(null)
      setEditingName("")
    } catch (error: any) {
      console.error("Failed to save tag:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể lưu tag",
      })
    }
  }

  // Delete single tag
  const handleDelete = async (tag: TagRow) => {
    if (tag.isNew) {
      setTags((prev) => prev.filter((t) => t.id !== tag.id))
      if (editingId === tag.id) {
        setEditingId(null)
        setEditingName("")
      }
      return
    }

    if (!confirm(`Xóa tag "${tag.name}"?`)) return

    try {
      await deleteTag(tag.id)
      setTags((prev) => prev.filter((t) => t.id !== tag.id))
      selectedIds.delete(tag.id)
      setSelectedIds(new Set(selectedIds))
      showToast({
        status: "success",
        title: "Thành công",
        content: `Tag "${tag.name}" đã được xóa`,
      })
    } catch (error) {
      console.error("Failed to delete tag:", error)
      showToast({
        status: "failed",
        title: "Lỗi",
        content: "Không thể xóa tag",
      })
    }
  }

  // Delete selected
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`Xóa ${selectedIds.size} tag đã chọn?`)) return

    try {
      const idsToDelete = Array.from(selectedIds).filter((id) => id > 0)
      await Promise.all(idsToDelete.map((id) => deleteTag(id)))
      setTags((prev) => prev.filter((t) => !selectedIds.has(t.id)))
      setSelectedIds(new Set())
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
        content: "Không thể xóa các tag",
      })
    }
  }

  // Start editing
  const startEdit = (tag: TagRow) => {
    setEditingId(tag.id)
    setEditingName(tag.name)
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  // Update color
  const handleColorChange = async (tag: TagRow, newColor: string) => {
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
          content: "Đã cập nhật màu tag",
        })
      }
      setColorDropdownId(null)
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
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Thẻ hội thoại</h1>
            <p className="text-sm text-slate-500 mt-1">
              Quản lý tags cho trang {channel.providerName}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadTags}
              className="flex items-center gap-2 px-4 py-2 border border-line rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RotateCcw size={16} />
              <span className="text-sm font-medium">Làm mới</span>
            </button>
            <button
              onClick={handleAddRow}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Plus size={19} />
              <span className="text-sm font-medium">Thêm thẻ</span>
            </button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm tag theo tên..."
              className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
            />
          </div>

          {/* Delete Selected */}
          {selectedIds.size > 0 && (
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteSelected}
            >
              <Trash2 className="w-4 h-4" />
              Xóa {selectedIds.size} thẻ
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-line overflow-hidden">
        <div className="overflow-auto custom-scrollbar" style={{ maxHeight: "calc(100vh - 280px)" }}>
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin mb-3"></div>
              <p className="text-sm text-slate-500">Đang tải danh sách tags...</p>
            </div>
          ) : filteredTags.length === 0 && searchQuery ? (
            <div className="text-center py-12">
              <p className="text-sm text-slate-500">Không tìm thấy tag nào</p>
            </div>
          ) : filteredTags.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center">
                <Plus className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500 font-medium">Chưa có tag nào</p>
              <p className="text-xs text-slate-400 mt-1">Nhấn &quot;Thêm Thẻ&quot; để bắt đầu!</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-slate-100 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="w-12 px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredTags.filter(t => !t.isNew).length && filteredTags.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 accent-primary cursor-pointer"
                    />
                  </th>
                  <th className="w-16 px-4 py-3 text-left text-xs font-semibold text-slate-600">
                    STT
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600">
                    Tên thẻ
                  </th>
                  <th className="w-32 px-4 py-3 text-left text-xs font-semibold text-slate-600">
                    Màu sắc
                  </th>
                  <th className="w-24 px-4 py-3 text-right text-xs font-semibold text-slate-600">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTags.map((tag, index) => (
                  <tr
                    key={tag.id}
                    className={clsx(
                      "hover:bg-slate-50 transition-colors",
                      tag.isNew && "bg-blue-50",
                    )}
                  >
                    {/* Checkbox */}
                    <td className="px-4 py-3">
                      {!tag.isNew && (
                        <input
                          type="checkbox"
                          checked={selectedIds.has(tag.id)}
                          onChange={() => toggleSelect(tag.id)}
                          className="w-4 h-4 accent-primary cursor-pointer"
                        />
                      )}
                    </td>

                    {/* STT */}
                    <td className="px-4 py-3 text-sm text-slate-600">{index + 1}</td>

                    {/* Name */}
                    <td className="px-4 py-3">
                      {editingId === tag.id ? (
                        <input
                          ref={editInputRef}
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          placeholder="Nhập tên tag..."
                          className="w-full px-3 py-1.5 text-sm border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-primary bg-white"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleSave(tag)
                            if (e.key === "Escape") {
                              if (tag.isNew) {
                                handleDelete(tag)
                              } else {
                                setEditingId(null)
                                setEditingName("")
                              }
                            }
                          }}
                        />
                      ) : (
                        <button
                          onClick={() => startEdit(tag)}
                          className="text-sm font-medium text-slate-800 hover:text-primary text-left w-full transition-colors"
                        >
                          {tag.name}
                        </button>
                      )}
                    </td>

                    {/* Color */}
                    <td className="px-4 py-3 relative">
                      <button
                        onClick={() =>
                          setColorDropdownId(colorDropdownId === tag.id ? null : tag.id)
                        }
                        className="flex items-center gap-2 w-full hover:bg-slate-50 transition-colors"
                      >
                        <div
                          className="w-full h-5 rounded-full"
                          style={{ backgroundColor: tag.color }}
                        />
                      </button>

                      {/* Color Dropdown */}
                      {colorDropdownId === tag.id && (
                        <>
                          <div
                            className="fixed inset-0 z-10"
                            onClick={() => setColorDropdownId(null)}
                          />
                          <div className="absolute left-3 min-w-max top-full mt-1 z-20 bg-white border border-slate-300 rounded-lg shadow-lg p-2">
                            <div className="grid grid-cols-5 gap-1.5">
                              {TAG_COLORS.map((color) => (
                                <button
                                  key={color.hex}
                                  onClick={() => handleColorChange(tag, color.hex)}
                                  className={clsx(
                                    "w-6 h-6 rounded-full transition-all hover:scale-110 outline-none",
                                    tag.color === color.hex && "ring-2 ring-offset-2 ring-primary"
                                  )}
                                  style={{ backgroundColor: color.hex }}
                                  title={color.name}
                                />
                              ))}
                            </div>
                          </div>
                        </>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <SingleIconButton
                          onClick={() => handleSave(tag)}
                          title="Lưu"
                          variant="primary"
                          disabled={!editingName.trim() || editingId !== tag.id}
                          icon={<Save size={16} />}
                        />
                        <SingleIconButton
                          onClick={() => handleDelete(tag)}
                          title="Xóa"
                          variant="danger"
                          icon={<Trash2 size={16} />}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

