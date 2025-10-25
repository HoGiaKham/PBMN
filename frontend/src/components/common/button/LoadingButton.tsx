import { LuRefreshCcw as RefreshCcw } from "react-icons/lu"
import React from "react"

type LoadingButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary"
  children: React.ReactNode
}

const variantClasses: Record<string, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300 border border-line",
}

const disabledVariantClasses: Record<string, string> = {
  primary: "bg-primary/50 text-white cursor-not-allowed",
  secondary: "bg-gray-200/70 text-gray-500 cursor-not-allowed",
}

export default function LoadingButton({
  variant = "primary",
  children,
  className = "",
  disabled,
  ...props
}: LoadingButtonProps) {
  const baseClass =
    "pl-4 pr-5 py-2 flex gap-2 items-center border border-line rounded-df text-[0.925rem] font-medium transition-colors duration-200 focus:outline-none"

  const variantClass = disabled
    ? disabledVariantClasses[variant] || ""
    : variantClasses[variant] || ""

  return (
    <button className={`${baseClass} ${variantClass} ${className}`} disabled={disabled} {...props}>
      <RefreshCcw size={18} />
      <span className="leading-none">{children}</span>
    </button>
  )
}
