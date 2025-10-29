"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import { Tag } from "@/features/conversation-tags"
import clsx from "clsx"
import { useEffect, useRef } from "react"
import { LuTrash2 as Trash2 } from "react-icons/lu"
import ColorPicker from "./ColorPicker"

interface TagRowProps {
  tag: Tag & { isNew?: boolean }
  index: number
  isSelected: boolean
  isEditing: boolean
  editingName: string
  onToggleSelect: (id: number) => void
  onStartEdit: (tag: Tag & { isNew?: boolean }) => void
  onEditNameChange: (name: string) => void
  onSave: (tag: Tag & { isNew?: boolean }) => void
  onDelete: (tag: Tag & { isNew?: boolean }) => void
  onColorChange: (tag: Tag & { isNew?: boolean }, color: string) => void
}

export default function TagRow({
  tag,
  index,
  isSelected,
  isEditing,
  editingName,
  onToggleSelect,
  onStartEdit,
  onEditNameChange,
  onSave,
  onDelete,
  onColorChange,
}: TagRowProps) {
  const editInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isEditing && editInputRef.current) {
      editInputRef.current.focus()
    }
  }, [isEditing])

  const handleBlur = () => {
    if (editingName.trim()) {
      onSave(tag)
    } else if (tag.isNew) {
      onDelete(tag)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && editingName.trim()) {
      onSave(tag)
    }
    if (e.key === "Escape") {
      if (tag.isNew) {
        onDelete(tag)
      } else {
        onStartEdit(tag)
      }
    }
  }

  return (
    <tr
      className={clsx(
        "hover:bg-slate-50 transition-colors",
        tag.isNew && "bg-blue-50/50",
      )}
    >
      {/* Checkbox */}
      <td className="px-4 py-3">
        {!tag.isNew && (
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect(tag.id)}
            className="w-4 h-4 accent-primary cursor-pointer"
          />
        )}
      </td>

      {/* STT */}
      <td className="px-4 py-3 text-sm text-slate-600">{index + 1}</td>

      {/* Name */}
      <td className="px-4 py-3">
        {isEditing ? (
          <input
            ref={editInputRef}
            type="text"
            value={editingName}
            onChange={(e) => onEditNameChange(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            placeholder="Nhập tên thẻ..."
            className="input-normal"
          />
        ) : (
          <button
            onClick={() => onStartEdit(tag)}
            className="text-sm font-medium text-slate-800 hover:text-primary text-left w-full transition-colors"
          >
            {tag.name}
          </button>
        )}
      </td>

      {/* Color */}
      <td className="px-4 py-3 relative">
        <ColorPicker currentColor={tag.color} onChange={(color) => onColorChange(tag, color)} />
      </td>

      {/* Actions */}
      <td className="px-4 py-3 text-right">
        <div className="flex items-center justify-end gap-1">
          <SingleIconButton
            onClick={() => onDelete(tag)}
            title="Xóa"
            variant="danger"
            icon={<Trash2 size={16} />}
          />
        </div>
      </td>
    </tr>
  )
}

