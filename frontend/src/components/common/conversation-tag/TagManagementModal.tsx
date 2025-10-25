"use client"

import Modal from "@/components/common/modal/Modal"
import { createTag, deleteTag, getAllTags, updateTag, type Tag } from "@/features/conversation-tags"
import clsx from "clsx"
import {
  LuPlus as Plus,
  LuSave as Save,
  LuSearch as Search,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import { useEffect, useRef, useState } from "react"
import Button from "../button/Button"
import SingleIconButton from "../button/SingleIconButton"

interface Props {
  isOpen: boolean
  onClose: () => void
  onTagsChanged?: () => void
}

const TAG_COLORS = [
  { name: "Blue", hex: "#1E40AF" }, // Xanh dương đậm - chuyên nghiệp
  { name: "Red", hex: "#B91C1C" }, // Đỏ mạnh - cảnh báo, spam
  { name: "Green", hex: "#15803D" }, // Xanh lá đậm - trạng thái thành công
  { name: "Yellow", hex: "#A16207" }, // Vàng tối - cảnh báo nhẹ
  { name: "Purple", hex: "#6D28D9" }, // Tím đậm - VIP, ưu tiên cao
  { name: "Pink", hex: "#BE185D" }, // Hồng đậm - nổi bật
  { name: "Indigo", hex: "#4338CA" }, // Xanh chàm đậm - hành động mạnh
  { name: "Orange", hex: "#C2410C" }, // Cam đậm - cần follow up
  { name: "Teal", hex: "#0F766E" }, // Xanh ngọc đậm - chăm sóc
  { name: "Cyan", hex: "#0E7490" }, // Xanh cyan đậm - trung tính sáng sủa
]

type TagRow = Tag & { isNew?: boolean }

export default function TagManagementModal({ isOpen, onClose, onTagsChanged }: Props) {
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
    if (isOpen) {
      loadTags()
    }
  }, [isOpen])

  const loadTags = async () => {
    setLoading(true)
    try {
      const data = await getAllTags()
      setTags(data)
      setSelectedIds(new Set())
      setSearchQuery("")
    } catch (error) {
      console.error("Failed to load tags:", error)
      alert("Không thể tải danh sách tag")
    } finally {
      setLoading(false)
    }
  }

  // Filtered tags based on search
  const filteredTags = tags.filter((tag) =>
    tag.name.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  // Toggle checkbox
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
    const tempId = -Date.now() // Negative để phân biệt với ID thật
    const newTag: TagRow = {
      id: tempId,
      name: "",
      color: TAG_COLORS[0].hex,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isNew: true,
    }
    setTags((prev) => [newTag, ...prev])
    setEditingId(tempId)
    setEditingName("")
    setTimeout(() => editInputRef.current?.focus(), 0)
  }

  // Save tag (create or update)
  const handleSave = async (tag: TagRow) => {
    if (!editingName.trim()) {
      alert("Tên tag không được để trống")
      return
    }

    try {
      if (tag.isNew) {
        // Create new tag
        const created = await createTag({
          name: editingName.trim(),
          color: tag.color,
        })
        setTags((prev) => prev.map((t) => (t.id === tag.id ? created : t)))
      } else {
        // Update existing tag
        const updated = await updateTag(tag.id, {
          name: editingName.trim(),
          color: tag.color,
        })
        setTags((prev) => prev.map((t) => (t.id === tag.id ? updated : t)))
      }
      setEditingId(null)
      setEditingName("")
      onTagsChanged?.()
    } catch (error: any) {
      console.error("Failed to save tag:", error)
      alert(error.message || "Không thể lưu tag")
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
      onTagsChanged?.()
    } catch (error) {
      console.error("Failed to delete tag:", error)
      alert("Không thể xóa tag")
    }
  }

  // Delete selected tags
  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return
    if (!confirm(`Xóa ${selectedIds.size} tag đã chọn?`)) return

    try {
      const idsToDelete = Array.from(selectedIds).filter((id) => id > 0) // Chỉ delete tag có ID thật
      await Promise.all(idsToDelete.map((id) => deleteTag(id)))
      setTags((prev) => prev.filter((t) => !selectedIds.has(t.id)))
      setSelectedIds(new Set())
      onTagsChanged?.()
    } catch (error) {
      console.error("Failed to delete tags:", error)
      alert("Không thể xóa các tag")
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
        onTagsChanged?.()
      }
      setColorDropdownId(null)
    } catch (error: any) {
      console.error("Failed to update color:", error)
      alert(error.message || "Không thể cập nhật màu")
    }
  }

  return (
    <Modal title="Quản lý Tags" isOpen={isOpen} onClose={onClose}>
      <div className="w-[55vw] max-w-[90vw] p-4">
        {/* Toolbar */}
        <div className="mb-3 flex items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm tag theo tên..."
              className="w-full pl-10 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteSelected}
              disabled={selectedIds.size === 0}
            >
              <Trash2 className="w-4 h-4" />
              Xóa {selectedIds.size} thẻ
            </Button>
            <Button onClick={handleAddRow} variant="primary" size="sm">
              Thêm thẻ hội thoại
            </Button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-auto custom-scrollbar h-[60vh] border border-line rounded-md">
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block w-8 h-8 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin mb-3"></div>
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
              <p className="text-xs text-slate-400 mt-1">Nhấn &quot;Thêm Tag&quot; để bắt đầu!</p>
            </div>
          ) : (
            <table className="w-full border-r border-line">
              <thead className="bg-slate-100 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="w-12 px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedIds.size === filteredTags.length && filteredTags.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 accent-blue-600 cursor-pointer"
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
                          className="w-full px-3 py-1.5 text-sm border border-blue-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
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
                          className="text-sm font-medium text-slate-800 hover:text-blue-600 text-left w-full transition-colors"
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
                        <div className="absolute left-3 min-w-max top-full -mt-3 z-10 bg-white border border-slate-300 rounded-lg shadow-lg p-2">
                          <div className="grid grid-cols-5 gap-1.5">
                            {TAG_COLORS.map((color) => (
                              <button
                                key={color.hex}
                                onClick={() => handleColorChange(tag, color.hex)}
                                className={clsx(
                                  "w-6 h-6 rounded-full transition-all hover:scale-110 outline-none",
                                )}
                                style={{ backgroundColor: color.hex }}
                                title={color.name}
                              />
                            ))}
                          </div>
                        </div>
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
      <div className="p-4 border-t border-line flex justify-end">
        <Button tabIndex={-1} type="button" variant="outline" size="sm" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </Modal>
  )
}
