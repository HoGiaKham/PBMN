import React from "react"
import { variantClasses } from "./Button"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  children: React.ReactNode
}

export default function IconButton({
  variant = "primary",
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  const variantClass = variantClasses[variant] || ""

  return (
    <button className={`btn-icon ${variantClass} ${className}`} disabled={disabled} {...props}>
      {children}
    </button>
  )
}
