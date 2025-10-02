import React from "react"

export const variantClasses: Record<string, string> = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  danger: "btn-danger",
  success: "btn-success",
  outline: "btn-outline",
}

export const sizeClasses: Record<string, string> = {
  sm: "!h-[32px] !px-2.5 !text-[0.8rem] !leading-normal !gap-1.5",
  md: "!h-[36px] !px-3 !text-[0.85rem] !leading-none",
  lg: "!h-[44px] !px-4 !text-[0.95rem] !leading-none",
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  size?: "sm" | "md" | "lg"
  children: React.ReactNode
}

export default function Button({
  variant = "primary",
  size = "md",
  children,
  className = "",
  ...props
}: ButtonProps) {
  const variantClass = variantClasses[variant] || ""
  const sizeClass = sizeClasses[size] || ""

  return (
    <button className={`btn ${variantClass} ${sizeClass} ${className}`} {...props}>
      {children}
    </button>
  )
}
