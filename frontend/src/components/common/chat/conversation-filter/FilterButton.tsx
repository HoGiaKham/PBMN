import type { ReactElement, ReactNode } from "react"
import React, { cloneElement } from "react"
import clsx from "clsx"

interface FilterButtonProps {
  icon: ReactElement
  hasActiveFilter: boolean
  onClick: () => void
  activeCount?: number
  iconSize?: string
  className?: string
}

export default function FilterButton({
  icon,
  hasActiveFilter,
  onClick,
  activeCount,
  iconSize = "w-[18px] h-[18px]",
  className,
}: FilterButtonProps) {
  const shouldShowBadge = hasActiveFilter && activeCount !== undefined && activeCount > 0

  // Clone icon element and apply iconSize className
  const existingClassName = (icon.props as { className?: string })?.className
  const iconWithClassName = cloneElement(icon, {
    className: clsx(iconSize, existingClassName),
  } as React.HTMLAttributes<HTMLElement>)

  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "relative w-[38px] h-[38px] border rounded-df flex items-center justify-center transition-colors",
        hasActiveFilter
          ? "bg-primary-bg text-primary border-primary hover:bg-primary-bg/80"
          : "bg-white text-slate-800 border-line hover:bg-slate-50",
        className,
      )}
    >
      {iconWithClassName}
      {shouldShowBadge && (
        <span className="absolute -top-1 -right-1 w-4 h-4 text-white text-[0.65rem] rounded-full flex items-center justify-center font-semibold bg-primary">
          {activeCount}
        </span>
      )}
    </button>
  )
}

interface FilterDropdownItemProps {
  icon: ReactElement
  children: ReactNode
  isActive: boolean
  onClick: () => void
  className?: string
}

export function FilterDropdownItem({
  icon,
  children,
  isActive,
  onClick,
  className,
}: FilterDropdownItemProps) {
  // Clone icon element and apply iconSize className
  const existingClassName = (icon.props as { className?: string })?.className
  const iconWithClassName = cloneElement(icon, {
    className: clsx("w-[17px] h-[17px]", existingClassName),
  } as React.HTMLAttributes<HTMLElement>)

  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        "w-full flex items-center gap-2.5 px-2 py-2 text-left rounded-sm transition-colors text-[0.8rem] tracking-[-0.15px]",
        isActive
          ? "bg-blue-50 text-blue-900 font-semibold"
          : "text-slate-800 hover:bg-slate-100",
        className,
      )}
    >
      {iconWithClassName}
      <span className="flex-1">{children}</span>
      {isActive && (
        <span className="w-2 h-2 bg-blue-900 rounded-full shrink-0" />
      )}
    </button>
  )
}

