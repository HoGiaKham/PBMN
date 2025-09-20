import Link from "next/link"
import React from "react"
import { variantClasses } from "./Button"

type LinkButtonProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  disabled?: boolean
  children: React.ReactNode
}

export default function LinkButton({
  href,
  variant = "primary",
  children,
  className = "",
  ...props
}: LinkButtonProps) {
  const variantClass = variantClasses[variant] || ""

  return (
    <Link href={href} className={`btn ${variantClass} ${className}`} {...props}>
      {children}
    </Link>
  )
}
