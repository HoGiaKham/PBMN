"use client"

import SearchInput from "@/components/common/form/SearchInput"
import clsx from "clsx"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import * as styles from "./dropdownStyles"

type DropdownPosition = "top-left" | "top-right" | "bottom-left" | "bottom-right"

interface BaseProps<T> {
  getLabel: (opt: T) => string
  getValue: (opt: T) => any
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  labelClassName?: string
  labelTextClassName?: string
  dropdownClassName?: string
  optionTextClassName?: string
  closeAfterSelect?: boolean
  searchable?: boolean
  searchPlaceholder?: string
  noResultsText?: string
  filter?: (opt: T, q: string) => boolean
  disabled?: boolean
  clearLabel?: string
  usePortal?: boolean
  position?: DropdownPosition
  contentMaxHeight?: string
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
//
export type DefaultSelectDropdownProps<T> = Props<T>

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
  labelTextClassName,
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
  usePortal = false,
  position = "bottom-left",
  contentMaxHeight,
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [dropdownPosition, setDropdownPosition] = useState({
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
    width: 0,
  })
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const popRef = useRef<HTMLDivElement | null>(null)
  const [mounted, setMounted] = useState(false)

  // Mount check for portal
  useEffect(() => {
    if (usePortal) {
      setMounted(true)
    }
  }, [usePortal])

  // Calculate position for portal
  useEffect(() => {
    if (!open || !usePortal || !btnRef.current) return

    const updatePosition = () => {
      if (!btnRef.current) return

      const rect = btnRef.current.getBoundingClientRect()
      const gap = 4

      let top = 0
      let bottom = 0
      let left = 0
      let right = 0

      switch (position) {
        case "top-left":
          bottom = window.innerHeight - rect.top + gap
          left = rect.left
          break
        case "top-right":
          bottom = window.innerHeight - rect.top + gap
          right = window.innerWidth - rect.right
          break
        case "bottom-left":
          top = rect.bottom + gap
          left = rect.left
          break
        case "bottom-right":
          top = rect.bottom + gap
          right = window.innerWidth - rect.right
          break
      }

      setDropdownPosition({
        top: top || 0,
        left: left || 0,
        bottom: bottom || 0,
        right: right || 0,
        width: rect.width,
      })
    }

    updatePosition()

    // Update position on scroll/resize
    const handleUpdate = () => {
      requestAnimationFrame(updatePosition)
    }
    window.addEventListener("scroll", handleUpdate, true)
    window.addEventListener("resize", handleUpdate)

    return () => {
      window.removeEventListener("scroll", handleUpdate, true)
      window.removeEventListener("resize", handleUpdate)
    }
  }, [open, usePortal, position])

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

  // Cleanup: Đóng dropdown khi component unmount để tránh lỗi insertBefore
  useEffect(() => {
    return () => {
      setOpen(false)
    }
  }, [])

  // Lắng nghe event để đóng dropdown khi form submit hoặc component unmount
  useEffect(() => {
    const handleCloseAll = () => {
      if (open) {
        setOpen(false)
      }
    }
    window.addEventListener("close-all-dropdowns", handleCloseAll)
    return () => {
      window.removeEventListener("close-all-dropdowns", handleCloseAll)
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

  const dropdownContent = (
    <DropdownContent
      open={open}
      popRef={popRef}
      usePortal={usePortal}
      dropdownPosition={dropdownPosition}
      searchable={searchable}
      searchPlaceholder={searchPlaceholder}
      filteredOptions={filteredOptions}
      onChange={onChange as (data: T | null) => void}
      closeAfterSelect={closeAfterSelect}
      setOpen={setOpen}
      allowClear={allowClear}
      value={value}
      clearLabel={clearLabel}
      labelClassName={labelClassName}
      noResultsText={noResultsText}
      getValue={getValue}
      getLabel={getLabel}
      optionTextClassName={optionTextClassName}
      dropdownClassName={dropdownClassName}
      setQuery={setQuery}
      contentMaxHeight={contentMaxHeight}
    />
  )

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
        <p className={clsx(styles.label, labelTextClassName)}>
          {label && <span className="font-medium text-slate-700">{label}:</span>}
          <span className="flex-1">{selectedOption ? getLabel(selectedOption) : placeholder}</span>
        </p>
        <svg width="14" height="14" viewBox="0 0 20 20" className="opacity-60">
          <path d="M5 7l5 5 5-5" fill="currentColor" />
        </svg>
      </button>

      {usePortal && mounted ? createPortal(dropdownContent, document.body) : dropdownContent}
    </div>
  )
}

interface DropdownContentProps<T> {
  open: boolean
  popRef: React.RefObject<HTMLDivElement | null>
  usePortal: boolean
  dropdownPosition: { top: number; left: number; bottom: number; right: number; width: number }
  searchable: boolean
  searchPlaceholder: string
  filteredOptions: T[]
  onChange: (data: T | null) => void
  closeAfterSelect: boolean
  setOpen: (open: boolean | ((prev: boolean) => boolean)) => void
  allowClear: boolean
  value: any
  clearLabel: string
  labelClassName?: string
  noResultsText: string
  getValue: (opt: T) => any
  getLabel: (opt: T) => string
  optionTextClassName?: string
  dropdownClassName?: string
  setQuery: (query: string) => void
  contentMaxHeight?: string
}

function DropdownContent<T>({
  open,
  popRef,
  usePortal,
  dropdownPosition,
  searchable,
  searchPlaceholder,
  filteredOptions,
  onChange,
  closeAfterSelect,
  setOpen,
  allowClear,
  value,
  clearLabel,
  labelClassName,
  noResultsText,
  getValue,
  getLabel,
  optionTextClassName,
  dropdownClassName,
  setQuery,
  contentMaxHeight,
}: DropdownContentProps<T>) {
  return (
    <MiniPresence isOpen={open}>
      {({ state, onTransitionEnd }) => (
        <div
          key="dropdown-content"
          ref={popRef}
          className={clsx("presence-slide-top motion-item", styles.popup, dropdownClassName, {
            "presence-slide-top--enter": state === "enter",
            "presence-slide-top--exit": state === "exit",
          })}
          onTransitionEnd={onTransitionEnd}
          style={
            usePortal
              ? {
                  position: "fixed",
                  ...(dropdownPosition.top > 0 && { top: `${dropdownPosition.top}px` }),
                  ...(dropdownPosition.left > 0 && { left: `${dropdownPosition.left}px` }),
                  ...(dropdownPosition.bottom > 0 && { bottom: `${dropdownPosition.bottom}px` }),
                  ...(dropdownPosition.right > 0 && { right: `${dropdownPosition.right}px` }),
                  width: `${dropdownPosition.width}px`,
                  zIndex: 9999,
                }
              : {}
          }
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
            className={clsx("overflow-auto custom-scrollbar p-1", !contentMaxHeight && "max-h-60")}
            style={contentMaxHeight ? { maxHeight: contentMaxHeight } : undefined}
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
                      className="h-4 w-4 min-w-4 min-h-4 cursor-pointer"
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
        </div>
      )}
    </MiniPresence>
  )
}
