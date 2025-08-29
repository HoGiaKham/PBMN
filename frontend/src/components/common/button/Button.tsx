import React from "react"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary"
  children: React.ReactNode
}

const variantClasses: Record<string, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300",
}

const disabledVariantClasses: Record<string, string> = {
  primary: "bg-primary/50 text-white cursor-not-allowed",
  secondary: "bg-gray-200/70 text-gray-500 cursor-not-allowed",
}

export default function Button({
  variant = "primary",
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const baseClass =
    "px-3.5 py-2 rounded-df text-[0.9rem] font-medium transition-colors duration-200 focus:outline-none"

  const variantClass = disabled
    ? disabledVariantClasses[variant] || ""
    : variantClasses[variant] || ""

  return (
    <button className={`${baseClass} ${variantClass} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  )
}
