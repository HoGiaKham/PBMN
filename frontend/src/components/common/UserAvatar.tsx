"use client"

import clsx from "clsx"

interface UserAvatarProps {
  name: string
  size?: "sm" | "md" | "lg"
  className?: string
  bgColor?: string
  textColor?: string
  borderColor?: string
}

/**
 * Component tạo avatar từ tên người dùng
 * Hiển thị initials (chữ cái đầu) từ fullName
 */
export default function UserAvatar({
  name,
  size = "md",
  className,
  bgColor,
  textColor,
  borderColor,
}: UserAvatarProps) {
  // Tạo initials từ name (tối đa 2 chữ cái)
  const getInitials = (fullName: string): string => {
    if (!fullName || !fullName.trim()) return "?"
    return fullName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const initials = getInitials(name)

  // Size classes
  const sizeClasses = {
    sm: "w-6 h-6 text-[0.65rem]",
    md: "w-8 h-8 text-[0.8rem]",
    lg: "w-10 h-10 text-[1rem]",
  }

  // Default colors (neutral gray tone)
  const defaultBgColor = bgColor || "bg-gray-100"
  const defaultTextColor = textColor || "text-gray-800"
  const defaultBorderColor = borderColor || "border-gray-300"

  return (
    <div
      className={clsx(
        "rounded-full flex items-center justify-center flex-shrink-0 font-medium leading-none border",
        sizeClasses[size],
        defaultBgColor,
        defaultBorderColor,
        className,
      )}
      title={name}
    >
      <span className={defaultTextColor}>{initials}</span>
    </div>
  )
}
