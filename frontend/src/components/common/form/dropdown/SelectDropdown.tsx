"use client"

import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useRef, useState } from "react"
import * as styles from "./dropdownStyles"

export interface Option<T> {
  value: T
  label: string | number
}

interface Props<T> {
  options: Option<T>[]
  value: T | null
  onChange: (val: T) => void
  label?: string
  placeholder?: string
  className?: string
  buttonClassName?: string
  closeAfterSelect?: boolean
  position?: "top" | "bottom"
}

export default function SelectDropdown<T>({
  options,
  value,
  onChange,
  label,
  placeholder = "Chọn...",
  className,
  buttonClassName,
  closeAfterSelect = true,
  position = "bottom",
}: Props<T>) {
  const [open, setOpen] = useState(false)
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

  const selectedOption = options.find((o) => o.value === value)

  return (
    <div className={clsx(styles.wrapper, className)}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={clsx(styles.button, buttonClassName)}
      >
        <p className={styles.label}>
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
            initial={{
              opacity: 0,
              y: position === "top" ? 6 : -6,
              scale: 0.98,
            }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{
              opacity: 0,
              y: position === "top" ? 6 : -6,
              scale: 0.98,
            }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={clsx(
              styles.popup,
              position === "top" ? "mb-2 bottom-full" : "mt-2"
            )}
          >
            <div className="max-h-72 overflow-auto custom-scrollbar p-1">
              {options.map((opt) => {
                const checked = opt.value === value
                return (
                  <label
                    key={String(opt.value)}
                    className={clsx(
                      styles.option,
                      checked ? styles.optionChecked : styles.optionUnchecked,
                    )}
                  >
                    <input
                      type="radio"
                      name="dropdown-radio"
                      className="h-4 w-4 cursor-pointer"
                      checked={checked}
                      onChange={() => {
                        onChange(opt.value)
                        if (closeAfterSelect) setOpen(false)
                      }}
                    />
                    <span
                      className={clsx(
                        styles.optionText,
                        checked ? styles.optionTextChecked : styles.optionTextUnchecked,
                      )}
                    >
                      {opt.label}
                    </span>
                  </label>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
