"use client"

import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"

interface Option<T> {
  label: string | React.ReactElement
  value: any
  data: T
}

interface Props<T> {
  options: Option<T>[]
  value: any
  onChange: ({ value, data }: { value: any; data: T }) => void
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  labelClassName?: string
  closeAfterSelect?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  noResultsText?: string
  filter?: (opt: Option<T>, q: string) => boolean
}

export default function AdvancedValueSelectDropdown<T>({
  options,
  value,
  onChange,
  label,
  placeholder = "Chọn...",
  className,
  buttonClassName,
  labelClassName,
  closeAfterSelect = true,
  searchable = true,
  searchPlaceholder = "Tìm kiếm...",
  noResultsText = "Không có kết quả",
  filter,
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node
      if (!btnRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false)
    }
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onEsc)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onEsc)
    }
  }, [open])

  // Reset query khi đóng dropdown
  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const selectedOption = options.find((o) => o.value == value)

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) =>
      filter ? filter(o, q) : String(o.label).toLowerCase().includes(q),
    )
  }, [options, query, filter])

  return (
    <div className={clsx("w-full relative inline-block text-left", className)}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(
          "w-full inline-flex items-center justify-between gap-2 rounded border border-line bg-white px-3 py-2 text-[0.85rem] hover:bg-gray-50",
          buttonClassName,
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <p className="flex items-center gap-2 text-nowrap truncate w-full text-left">
          {label && <span className="font-medium text-slate-700">{label}:</span>}
          <span className="flex-1">{selectedOption?.label ?? placeholder}</span>
        </p>
        <svg width="14" height="14" viewBox="0 0 20 20" className="opacity-60">
          <path d="M5 7l5 5 5-5" fill="currentColor" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={popRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute right-0 z-[21] mt-2 w-full rounded-md border border-line bg-white shadow-lg"
            role="listbox"
          >
            {searchable && (
              <div className="p-2 border-b border-line">
                <SearchInput
                  placeholder={searchPlaceholder}
                  className="w-full shadow-none"
                  onChange={(val) => setQuery(val)}
                  onSubmit={() => {
                    if (filteredOptions.length > 0) {
                      onChange(filteredOptions[0].value)
                      if (closeAfterSelect) setOpen(false)
                    }
                  }}
                />
              </div>
            )}

            <div className="max-h-72 overflow-auto custom-scrollbar p-1">
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">{noResultsText}</p>
              ) : (
                filteredOptions.map((opt) => {
                  const checked = opt.value == value

                  return (
                    <label
                      key={String(opt.value)}
                      className={clsx(
                        "flex cursor-pointer items-center gap-2 rounded px-3 py-2",
                        checked ? "bg-primary-bg" : "hover:bg-gray-50",
                        labelClassName,
                      )}
                    >
                      <input
                        type="radio"
                        name="dropdown-radio"
                        className="h-4 w-4 cursor-pointer"
                        checked={checked}
                        onChange={() => {
                          onChange({ value: opt.value, data: opt.data })
                          if (closeAfterSelect) setOpen(false)
                        }}
                      />
                      <span
                        className={clsx(
                          "truncate text-sm",
                          checked ? "text-primary font-medium" : "text-slate-800",
                        )}
                      >
                        {opt.label}
                      </span>
                    </label>
                  )
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
