import React, { useRef, useState } from "react"

type TagsEditorProps = {
  value: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export default function TagsEditor({
  value,
  onChange,
  placeholder = "Nhập thẻ và nhấn Enter…",
  disabled,
  className = "",
}: TagsEditorProps) {
  const [input, setInput] = useState("")
  const [editingIndex, setEditingIndex] = useState<number | null>(null)
  const [editingValue, setEditingValue] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const commitAdd = () => {
    const raw = input.trim()
    if (!raw) return
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    if (parts.length) {
      onChange([...value, ...parts])
      setInput("")
    }
  }

  const removeAt = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx))
  }

  const startEdit = (idx: number) => {
    if (disabled) return
    setEditingIndex(idx)
    setEditingValue(value[idx])
  }

  const commitEdit = () => {
    if (editingIndex === null) return
    const v = editingValue.trim()
    const next = [...value]
    if (!v) {
      // nếu rỗng thì xoá tag
      next.splice(editingIndex, 1)
    } else {
      next[editingIndex] = v
    }
    onChange(next)
    setEditingIndex(null)
    setEditingValue("")
  }

  const cancelEdit = () => {
    setEditingIndex(null)
    setEditingValue("")
  }

  return (
    <div className={`w-full rounded-sm border border-line px-2 py-2 bg-white ${className}`}>
      <div className="flex flex-wrap gap-2">
        {value.map((tag, idx) => (
          <div
            key={`${tag}-${idx}`}
            className="inline-flex items-center gap-2 bg-slate-100 border border-slate-300 rounded-sm pl-2 pr-1 h-[30px]"
          >
            {editingIndex === idx ? (
              <input
                autoFocus
                value={editingValue}
                onChange={(e) => setEditingValue(e.target.value)}
                onBlur={commitEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitEdit()
                  if (e.key === "Escape") cancelEdit()
                }}
                className="bg-transparent outline-none text-[0.825rem] w-[140px]"
                disabled={disabled}
              />
            ) : (
              <button
                type="button"
                onDoubleClick={() => startEdit(idx)}
                className="text-[0.825rem] text-slate-800"
                title="Double-click để sửa"
                disabled={disabled}
              >
                {tag}
              </button>
            )}

            {!disabled && (
              <button
                type="button"
                onClick={() => removeAt(idx)}
                className="rounded p-0 hover:bg-slate-200"
                aria-label="Xoá"
                title="Xoá"
              >
                ×
              </button>
            )}
          </div>
        ))}

        {/* Input thêm tag mới */}
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault()
              commitAdd()
            } else if (e.key === "Backspace" && !input && value.length && !disabled) {
              // backspace khi input rỗng → xoá tag cuối
              removeAt(value.length - 1)
            }
          }}
          placeholder={value.length ? "" : placeholder}
          className="flex-1 min-w-[140px] bg-transparent outline-none text-[0.85rem] placeholder:text-[0.85rem]"
          disabled={disabled}
        />
      </div>
    </div>
  )
}
