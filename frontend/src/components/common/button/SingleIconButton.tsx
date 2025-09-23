import React from "react"

type Variant = "primary" | "danger"

type SingleIconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  icon: React.ReactNode
  title?: string
}

const variantClasses: Record<Variant, string> = {
  primary: "hover:bg-primary/10 text-primary",
  danger: "hover:bg-red-100 text-red-600",
}

export default function SingleIconButton({
  variant = "primary",
  icon,
  className = "",
  disabled,
  title,
  ...props
}: SingleIconButtonProps) {
  const baseClass =
    "outline-none group p-2 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"

  const variantClass = variantClasses[variant]

  return (
    <button
      className={`${baseClass} ${variantClass} ${className}`}
      disabled={disabled}
      title={title}
      {...props}
    >
      {/* Icon wrapper riêng để scale khi hover */}
      <span className="transition-transform group-hover:scale-110">{icon}</span>
    </button>
  )
}
