import Link from "next/link"
import React from "react"

type LinkButtonProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  variant?: "primary" | "secondary"
  disabled?: boolean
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

export default function LinkButton({
  href,
  variant = "primary",
  children,
  className = "",
  disabled,
  ...props
}: LinkButtonProps) {
  const baseClass =
    "px-3.5 min-h-[35px] max-h-[35px] flex items-center gap-2 rounded-sm text-[0.9rem] leading-none tracking-[-0.02em] font-semibold transition-colors duration-200 focus:outline-none"

  const variantClass = disabled
    ? disabledVariantClasses[variant] || ""
    : variantClasses[variant] || ""

  return (
    <Link href={href} className={`${baseClass} ${variantClass} ${className}`} {...props}>
      {children}
    </Link>
  )
}
