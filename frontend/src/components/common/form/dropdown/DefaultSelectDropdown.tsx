"use client"

import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useRef, useState } from "react"
import * as styles from "./dropdownStyles"

interface BaseProps<T> {
  getLabel: (opt: T) => string
  getValue: (opt: T) => any
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  labelClassName?: string
  dropdownClassName?: string
  optionTextClassName?: string
  closeAfterSelect?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  noResultsText?: string
  filter?: (opt: T, q: string) => boolean
  disabled?: boolean
  clearLabel?: string
}

// Trường hợp có allowClear = true
interface ClearableProps<T> extends BaseProps<T> {
  options: T[]
  allowClear: true
  value: any | null
  onChange: (data: T | null) => void
}

// Trường hợp không allowClear hoặc undefined
interface NonClearableProps<T> extends BaseProps<T> {
  options: T[]
  allowClear?: false
  value: any
  onChange: (data: T) => void
}

type Props<T> = ClearableProps<T> | NonClearableProps<T>

export default function DefaultSelectDropdown<T>({
  options,
  value,
  onChange,
  getLabel,
  getValue,
  label,
  placeholder = "Chọn...",
  className,
  buttonClassName,
  labelClassName,
  dropdownClassName,
  optionTextClassName,
  closeAfterSelect = true,
  searchable = true,
  searchPlaceholder = "Tìm kiếm...",
  noResultsText = "Không có kết quả",
  filter,
  disabled = false,
  allowClear = false,
  clearLabel = "-- Không chọn --",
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

  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const selectedOption = options.find((o) => getValue(o) == value)

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => (filter ? filter(o, q) : getLabel(o).toLowerCase().includes(q)))
  }, [options, query, filter, getLabel])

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

      <AnimatePresence>
        {open && (
          <motion.div
            ref={popRef}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 6, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={clsx(styles.popup, dropdownClassName)}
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

            <div className="max-h-72 overflow-auto custom-scrollbar p-1">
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
                      ;(onChange as (data: T | null) => void)(null)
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
                          optionTextClassName,
                        )}
                      >
                        {getLabel(opt)}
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
