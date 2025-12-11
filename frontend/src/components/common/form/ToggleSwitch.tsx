"use client"

import clsx from "clsx"
import { BASE_LABEL_CLASS } from "./inputStyles"

type ToggleSwitchProps = {
  id?: string
  name?: string
  checked: boolean
  onChange: (checked: boolean) => void
  className?: string
  label?: string
  disabled?: boolean
}

export default function ToggleSwitch({
  id,
  name,
  checked,
  onChange,
  className,
  label,
  disabled = false,
}: ToggleSwitchProps) {
  return (
    <div className={clsx("inline-flex items-center gap-2", className)}>
      <label
        htmlFor={id}
        className={clsx(
          "relative inline-flex items-center",
          disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer",
        )}
      >
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="sr-only peer"
        />
        <div
          className={clsx(
            "w-9 h-5 bg-gray-300 rounded-full peer",
            "peer-checked:bg-primary transition-colors duration-300",
            "peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50",
          )}
        />
        <div
          className={clsx(
            "absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full shadow",
            "transition-all duration-300 peer-checked:translate-x-4",
          )}
        />
      </label>
      {label && (
        <label htmlFor={id} className={clsx(BASE_LABEL_CLASS, "select-none")}>
          {label}
        </label>
      )}
    </div>
  )
}
