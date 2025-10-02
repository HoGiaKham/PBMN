import React from "react"
import { variantClasses, sizeClasses } from "./Button"

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  size?: "sm" | "md" | "lg"
  children: React.ReactNode
}

export default function IconButton({
  variant = "primary",
  size = "md",
  children,
  className = "",
  disabled,
  ...props
}: IconButtonProps) {
  const variantClass = variantClasses[variant] || ""
  const sizeClass = sizeClasses[size] || ""

  return (
    <button
      className={`btn-icon ${variantClass} ${sizeClass} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  )
}
