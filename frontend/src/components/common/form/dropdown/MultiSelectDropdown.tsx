"use client"

import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import { useEffect, useMemo, useRef, useState } from "react"
import * as styles from "./dropdownStyles"
import { MiniPresence } from "@/components/common/animations"

interface Props<T> {
  options: T[]
  value: T[]
  onChange: (values: T[]) => void
  getValue: (opt: T) => any
  getLabel: (opt: T) => string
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
  allowClear?: boolean
}

export default function MultiSelectDropdown<T>({
  options,
  value,
  onChange,
  getValue,
  getLabel,
  label,
  placeholder = "Chọn...",
  className,
  buttonClassName,
  labelClassName,
  closeAfterSelect = false,
  searchable = true,
  searchPlaceholder = "Tìm kiếm...",
  noResultsText = "Không có kết quả",
  filter,
  disabled = false,
  allowClear = false,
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

  const selectedValues = useMemo(() => {
    return new Set(value.map((v) => getValue(v)))
  }, [value, getValue])

  const displayText = useMemo(() => {
    if (value.length === 0) return placeholder
    if (value.length === 1) {
      const option = options.find((o) => getValue(o) === getValue(value[0]))
      return option ? getLabel(option) : placeholder
    }
    return `Đã chọn ${value.length} mục`
  }, [value, options, getValue, getLabel, placeholder])

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => (filter ? filter(o, q) : getLabel(o).toLowerCase().includes(q)))
  }, [options, query, filter, getLabel])

  const toggleOption = (option: T) => {
    const optionValue = getValue(option)
    const isSelected = selectedValues.has(optionValue)

    if (isSelected) {
      onChange(value.filter((v) => getValue(v) !== optionValue))
    } else {
      onChange([...value, option])
    }

    if (closeAfterSelect) setOpen(false)
  }

  const handleClear = () => {
    onChange([])
  }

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
          <span className="flex-1">{displayText}</span>
        </p>
        {allowClear && value.length > 0 && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation()
              handleClear()
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                e.stopPropagation()
                handleClear()
              }
            }}
            className="ml-2 text-red-500 hover:text-red-700 cursor-pointer select-none"
          >
            ×
          </span>
        )}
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
                />
              </div>
            )}

            <div className="max-h-60 overflow-auto custom-scrollbar p-1">
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">{noResultsText}</p>
              ) : (
                filteredOptions.map((opt, index) => {
                  const optionValue = getValue(opt)
                  const checked = selectedValues.has(optionValue)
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
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer rounded"
                        checked={checked}
                        onChange={() => toggleOption(opt)}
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
            </div>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}
