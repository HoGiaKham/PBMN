"use client"

import clsx from "clsx"
import { createPortal } from "react-dom"
import { useCallback, useEffect, useRef, useState } from "react"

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
  { name: "Lime", hex: "#65A30D" },
  { name: "Slate", hex: "#1F2937" },
  { name: "Gold", hex: "#D97706" },
  { name: "Magenta", hex: "#9D174D" },
  { name: "Aqua", hex: "#0891B2" },
]

interface ColorPickerProps {
  currentColor: string
  onChange: (color: string) => void
}

export default function ColorPicker({ currentColor, onChange }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const dropdownRef = useRef<HTMLDivElement | null>(null)
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, right: 0 })

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const updateDropdownPosition = useCallback(() => {
    if (!triggerRef.current) return

    const triggerRect = triggerRef.current.getBoundingClientRect()
    const dropdownWidth = dropdownRef.current?.offsetWidth ?? triggerRect.width
    const dropdownHeight = dropdownRef.current?.offsetHeight ?? triggerRect.height
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const padding = 8

    let top = triggerRect.bottom + padding
    if (top + dropdownHeight > viewportHeight - padding) {
      top = Math.max(padding, triggerRect.top - dropdownHeight - padding)
    }

    let left = triggerRect.right - dropdownWidth
    if (left < padding) {
      left = padding
    }
    if (left + dropdownWidth > viewportWidth - padding) {
      left = Math.max(padding, viewportWidth - dropdownWidth - padding)
    }

    const right = Math.max(padding, viewportWidth - left - dropdownWidth)

    setDropdownPosition({ top, right })
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const handleScroll = () => updateDropdownPosition()
    const handleResize = () => updateDropdownPosition()

    const rafId = window.requestAnimationFrame(updateDropdownPosition)
    window.addEventListener("scroll", handleScroll, true)
    window.addEventListener("resize", handleResize)

    return () => {
      window.cancelAnimationFrame(rafId)
      window.removeEventListener("scroll", handleScroll, true)
      window.removeEventListener("resize", handleResize)
    }
  }, [isOpen, updateDropdownPosition])

  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen])

  const handleColorSelect = (color: string) => {
    onChange(color)
    setIsOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 w-full hover:opacity-80 transition-opacity"
      >
        <div
          className="w-full h-5 rounded-full border border-slate-200"
          style={{ backgroundColor: currentColor }}
        />
      </button>

      {isMounted &&
        isOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[1000]" onClick={() => setIsOpen(false)} />
            <div
              ref={dropdownRef}
              className="fixed z-[1001] min-w-[160px] rounded-df border border-line bg-white p-2 shadow-lg"
              style={{ top: dropdownPosition.top, right: dropdownPosition.right }}
            >
              <div className="grid grid-cols-5 gap-2.5">
                {TAG_COLORS.map((color) => (
                  <button
                    key={color.hex}
                    onClick={() => handleColorSelect(color.hex)}
                    className={clsx(
                      "h-6 w-6 rounded-full outline-none transition-all hover:scale-110",
                      currentColor === color.hex && "ring-2 ring-offset-2 ring-primary",
                    )}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  )
}
