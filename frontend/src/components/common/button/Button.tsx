import React from "react"

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  children: React.ReactNode
}

export const variantClasses: Record<string, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-secondary",
  success: "btn-secondary",
  outline: "btn-secondary",
}

export const disabledVariantClasses: Record<string, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-secondary",
  success: "btn-secondary",
  outline: "btn-secondary",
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
