import React from "react"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  children: React.ReactNode
}

export const variantClasses: Record<string, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
}

export const disabledVariantClasses: Record<string, string> = {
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
  const variantClass = disabled
    ? disabledVariantClasses[variant] || ""
    : variantClasses[variant] || ""

  return (
    <button className={`btn ${variantClass} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  )
}
