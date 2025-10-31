"use client"

import clsx from "clsx"
import { useState } from "react"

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
]

interface ColorPickerProps {
  currentColor: string
  onChange: (color: string) => void
}

export default function ColorPicker({ currentColor, onChange }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false)

  const handleColorSelect = (color: string) => {
    onChange(color)
    setIsOpen(false)
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full hover:opacity-80 transition-opacity"
      >
        <div
          className="w-full h-5 rounded-full border border-slate-200"
          style={{ backgroundColor: currentColor }}
        />
      </button>

      {/* Color Dropdown */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute left-3 min-w-max top-full mt-1 z-20 bg-white border border-line rounded-lg shadow-lg p-2">
            <div className="grid grid-cols-5 gap-1.5">
              {TAG_COLORS.map((color) => (
                <button
                  key={color.hex}
                  onClick={() => handleColorSelect(color.hex)}
                  className={clsx(
                    "w-6 h-6 rounded-full transition-all hover:scale-110 outline-none",
                    currentColor === color.hex && "ring-2 ring-offset-2 ring-primary",
                  )}
                  style={{ backgroundColor: color.hex }}
                  title={color.name}
                />
              ))}
            </div>
          </div>
        </>
      )}
    </>
  )
}
