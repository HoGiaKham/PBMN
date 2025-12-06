"use client"

import { useFacebookProfilePicture } from "@/hooks/queries/useFacebookProfilePicture"
import clsx from "clsx"
import Image from "next/image"
import { useState } from "react"
import { LuBan } from "react-icons/lu"

interface FacebookProfilePictureProps {
  psid: string | undefined
  accessToken: string | undefined
  enabled?: boolean
  size?: number
  alt?: string
  className?: string
}

/**
 * Component để hiển thị Facebook profile picture với loading state và error handling
 * 
 * Flow:
 * 1. Khi enabled = true, bắt đầu fetch từ Facebook API
 * 2. Trong lúc fetch, hiển thị skeleton pulse
 * 3. Khi có URL, render Image với URL đó
 * 4. Nếu Image load fail, fallback về placeholder
 */
export function FacebookProfilePicture({
  psid,
  accessToken,
  enabled = true,
  size = 44,
  alt = "Profile",
  className,
}: FacebookProfilePictureProps) {
  const [isImageLoaded, setIsImageLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  const { data: profilePictureData, isLoading } = useFacebookProfilePicture(psid, accessToken, {
    enabled,
    width: size,
    height: size,
  })

  // Hiển thị skeleton pulse khi đang loading hoặc chưa có data
  if (isLoading || profilePictureData === undefined) {
    return (
      <div
        className={clsx(
          "rounded-full border border-line bg-slate-200 animate-pulse",
          className,
        )}
        style={{ width: size, height: size }}
      />
    )
  }

  // Hiển thị icon banned nếu user đã block page hoặc page block user
  if (profilePictureData?.isBlocked) {
    return (
      <div
        className={clsx(
          "rounded-full border border-line bg-white flex items-center justify-center",
          className,
        )}
        style={{ width: size, height: size }}
        title="Người dùng đã chặn trang hoặc trang đã chặn người dùng"
      >
        <LuBan className="text-red-700" size={size * 0.45} />
      </div>
    )
  }

  // Khi có URL, render Image
  return (
    <div className={clsx("relative", className)} style={{ width: size, height: size }}>
      {/* Skeleton pulse khi Image chưa load xong */}
      {!isImageLoaded && !hasError && (
        <div
          className="absolute inset-0 rounded-full border border-line bg-slate-200 animate-pulse"
          style={{ width: size, height: size }}
        />
      )}
      <Image
        src={profilePictureData?.url || "/images/avatar-placeholder.png"}
        alt={alt}
        width={size}
        height={size}
        className={clsx(
          "rounded-full border border-line object-cover transition-opacity duration-150",
          !isImageLoaded && !hasError && "opacity-0",
        )}
        style={{ width: size, height: size }}
        unoptimized={!!profilePictureData?.url}
        loading="lazy"
        onLoad={() => setIsImageLoaded(true)}
        onError={(e) => {
          setIsImageLoaded(true)
          setHasError(true)
          const img = e.target as HTMLImageElement
          img.src = "/images/avatar-placeholder.png"
        }}
      />
    </div>
  )
}

