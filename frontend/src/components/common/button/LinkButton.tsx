import Link from "next/link"
import type { Route } from "next"
import React from "react"
import { sizeClasses, variantClasses } from "./Button"

type LinkButtonProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: Route
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  size?: "sm" | "md" | "lg"
  disabled?: boolean
  children: React.ReactNode
}

export default function LinkButton({
  href,
  variant = "primary",
  size = "md",
  children,
  className = "",
  ...props
}: LinkButtonProps) {
  const variantClass = variantClasses[variant] || ""
  const sizeClass = sizeClasses[size] || ""

  return (
    <Link href={href} className={`btn ${variantClass} ${sizeClass} ${className}`} {...props}>
      {children}
    </Link>
  )
}
