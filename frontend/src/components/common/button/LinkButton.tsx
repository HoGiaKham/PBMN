import Link from "next/link"
import React from "react"

type LinkButtonProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  variant?: "primary" | "secondary"
  children: React.ReactNode
}

const variantClasses: Record<string, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "bg-gray-200 text-gray-900 hover:bg-gray-300",
}

export default function LinkButton({
  href,
  variant = "primary",
  children,
  className = "",
  ...props
}: LinkButtonProps) {
  const baseClass =
    "px-4 py-2 rounded-df text-[0.95rem] font-semibold transition-colors duration-200 focus:outline-none"

  const variantClass = variantClasses[variant] || ""

  return (
    <Link href={href} className={`${baseClass} ${variantClass} ${className}`} {...props}>
      {children}
    </Link>
  )
}
