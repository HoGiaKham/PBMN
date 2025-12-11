"use client"

import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import { useEffect, useMemo, useRef, useState } from "react"
import * as styles from "./dropdownStyles"
import { MiniPresence } from "@/components/common/animations"

interface Props<T> {
  options: T[]
  value: any
  onChange: (data: T | null) => void
  getLabel: (opt: T) => string
  getValue: (opt: T) => any
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  labelClassName?: string
  closeAfterSelect?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  noResultsText?: string
  filter?: (opt: T, q: string) => boolean
  disabled?: boolean

  // lazy load props
  onLoadMore?: () => Promise<T[]>
  hasMore?: boolean
  loadingText?: string
  endText?: string

  // clear option
  allowClear?: boolean
  clearLabel?: string
}

export default function LazySelectDropdown<T>({
  options,
  value,
  onChange,
  getLabel,
  getValue,
  label,
  placeholder = "-- Không chọn --",
  className,
  buttonClassName,
  labelClassName,
  closeAfterSelect = true,
  searchable = true,
  searchPlaceholder = "Tìm kiếm...",
  noResultsText = "Không có kết quả",
  filter,
  disabled = false,
  onLoadMore,
  hasMore = false,
  loadingText = "Đang tải...",
  endText = "Hết dữ liệu",
  allowClear = false,
  clearLabel = "-- Không chọn --",
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [localOptions, setLocalOptions] = useState<T[]>(options)
  const [loading, setLoading] = useState(false)

  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setLocalOptions(options)
  }, [options])

  // đóng khi click ngoài hoặc nhấn ESC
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

  // reset query khi đóng
  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  // scroll handler để lazy load
  const handleScroll = async (e: React.UIEvent<HTMLDivElement>) => {
    if (!onLoadMore || !hasMore || loading) return
    const el = e.currentTarget
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 20
    if (nearBottom) {
      setLoading(true)
      const newItems = await onLoadMore()
      setLocalOptions((prev) => [...prev, ...newItems])
      setLoading(false)
    }
  }

  const selectedOption = localOptions.find((o) => getValue(o) == value)

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return localOptions
    return localOptions.filter((o) =>
      filter ? filter(o, q) : getLabel(o).toLowerCase().includes(q),
    )
  }, [localOptions, query, filter, getLabel])

  return (
    <div className={clsx(styles.wrapper, className)}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => !disabled && setOpen((v) => !v)}
        className={clsx(
          styles.button,
          disabled && "cursor-not-allowed opacity-60",
          buttonClassName,
        )}
      >
        <p className={styles.label}>
          {label && <span className="font-medium text-slate-700">{label}:</span>}
          <span className="flex-1">{selectedOption ? getLabel(selectedOption) : placeholder}</span>
        </p>
        <svg width="14" height="14" viewBox="0 0 20 20" className="opacity-60">
          <path d="M5 7l5 5 5-5" fill="currentColor" />
        </svg>
      </button>

      <MiniPresence isOpen={open}>
        {({ state, onTransitionEnd }) => (
          <div
            ref={popRef}
            onTransitionEnd={onTransitionEnd}
            className={clsx(
              "presence-slide-top",
              state === "enter" && "presence-slide-top--enter",
              state === "exit" && "presence-slide-top--exit",
              styles.popup,
            )}
          >
            {searchable && (
              <div className="p-2 border-b border-line">
                <SearchInput
                  placeholder={searchPlaceholder}
                  className="w-full shadow-none"
                  onChange={(val) => setQuery(val)}
                  onSubmit={() => {
                    if (filteredOptions.length > 0) {
                      onChange(filteredOptions[0])
                      if (closeAfterSelect) setOpen(false)
                    }
                  }}
                />
              </div>
            )}

            <div
              ref={scrollRef}
              className="max-h-72 overflow-auto custom-scrollbar p-1"
              onScroll={handleScroll}
            >
              {/* Option clear selection */}
              {allowClear && (
                <label
                  className={clsx(
                    styles.option,
                    value == null ? styles.optionChecked : styles.optionUnchecked,
                    labelClassName,
                  )}
                >
                  <input
                    type="radio"
                    name="dropdown-radio"
                    className="h-4 w-4 cursor-pointer"
                    checked={value == null}
                    onChange={() => {
                      onChange(null)
                      if (closeAfterSelect) setOpen(false)
                    }}
                  />
                  <span
                    className={clsx(
                      styles.optionText,
                      value == null ? styles.optionTextChecked : styles.optionTextUnchecked,
                    )}
                  >
                    {clearLabel}
                  </span>
                </label>
              )}

              {/* Các option từ API */}
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">{noResultsText}</p>
              ) : (
                filteredOptions.map((opt, index) => {
                  const checked = getValue(opt) == value
                  return (
                    <label
                      key={index}
                      className={clsx(
                        styles.option,
                        checked ? styles.optionChecked : styles.optionUnchecked,
                        labelClassName,
                      )}
                    >
                      <input
                        type="radio"
                        name="dropdown-radio"
                        className="h-4 w-4 cursor-pointer"
                        checked={checked}
                        onChange={() => {
                          onChange(opt)
                          if (closeAfterSelect) setOpen(false)
                        }}
                      />
                      <span
                        className={clsx(
                          styles.optionText,
                          checked ? styles.optionTextChecked : styles.optionTextUnchecked,
                        )}
                      >
                        {getLabel(opt)}
                      </span>
                    </label>
                  )
                })
              )}

              {onLoadMore && (
                <div className="py-2 text-center text-[0.775rem] text-slate-400">
                  {loading ? loadingText : hasMore ? "Kéo xuống để tải thêm..." : endText}
                </div>
              )}
            </div>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
