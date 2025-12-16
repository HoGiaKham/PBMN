"use client"

import { useFacebookProfilePicture } from "@/hooks/queries/useFacebookProfilePicture"
import clsx from "clsx"
import Image from "next/image"
import { memo, useRef, useEffect, useState } from "react"
import { LuBan } from "react-icons/lu"

interface ConversationFacebookProfilePictureProps {
  psid: string | undefined
  accessToken: string | undefined
  enabled?: boolean
  size?: number
  alt?: string
  className?: string
}

/**
 * Component để hiển thị Facebook profile picture với loading state và error handling
 * Sử dụng trong conversation-sidebar
 *
 * Flow:
 * 1. Khi enabled = true, bắt đầu fetch từ Facebook API
 * 2. Trong lúc fetch, hiển thị skeleton pulse
 * 3. Khi có URL, preload ảnh trong background (HTMLImageElement ẩn)
 * 4. Chỉ render Image component khi ảnh đã preload xong (không có nhấp nháy)
 * 5. Nếu call API fail (bị block), hiển thị icon banned ngay lập tức
 * 6. Sau khi ảnh load xong, không bị re-render bởi các yếu tố bên ngoài
 */
function ConversationFacebookProfilePictureComponent({
  psid,
  accessToken,
  enabled = true,
  size = 44,
  alt = "Profile",
  className,
}: ConversationFacebookProfilePictureProps) {
  // Sử dụng ref để track URL đã load để tránh reset state khi re-render
  const loadedUrlRef = useRef<string | null>(null)
  // Ref để lưu preload image element
  const preloadImageRef = useRef<HTMLImageElement | null>(null)
  // State để trigger re-render khi ảnh preload xong (chỉ update khi URL thay đổi)
  const [imageLoadState, setImageLoadState] = useState<{
    isPreloaded: boolean
    hasError: boolean
    url: string | null
  }>({
    isPreloaded: false,
    hasError: false,
    url: null,
  })

  const { data: profilePictureData, isLoading } = useFacebookProfilePicture(psid, accessToken, {
    enabled,
    width: size,
    height: size,
  })

  const currentUrl = profilePictureData?.url || null

  // Preload ảnh trước khi render để tránh nhấp nháy
  useEffect(() => {
    if (currentUrl !== loadedUrlRef.current && currentUrl !== null) {
      // Cleanup preload image cũ nếu có
      if (preloadImageRef.current) {
        preloadImageRef.current.onload = null
        preloadImageRef.current.onerror = null
        preloadImageRef.current = null
      }

      loadedUrlRef.current = currentUrl
      setImageLoadState({
        isPreloaded: false,
        hasError: false,
        url: currentUrl,
      })

      // Tạo Image object ẩn để preload
      const img = document.createElement("img")
      preloadImageRef.current = img

      img.onload = () => {
        // Chỉ update khi URL vẫn khớp (tránh race condition)
        if (currentUrl === loadedUrlRef.current) {
          setImageLoadState({
            isPreloaded: true,
            hasError: false,
            url: currentUrl,
          })
        }
      }

      img.onerror = () => {
        // Chỉ update khi URL vẫn khớp
        if (currentUrl === loadedUrlRef.current) {
          setImageLoadState({
            isPreloaded: true,
            hasError: true,
            url: currentUrl,
          })
        }
      }

      // Bắt đầu load ảnh
      img.src = currentUrl
    }

    // Cleanup khi component unmount hoặc URL thay đổi
    return () => {
      if (preloadImageRef.current) {
        preloadImageRef.current.onload = null
        preloadImageRef.current.onerror = null
        preloadImageRef.current = null
      }
    }
  }, [currentUrl])

  // Hiển thị skeleton pulse khi đang loading hoặc chưa có data
  if (isLoading || profilePictureData === undefined) {
    return (
      <div
        className={clsx("rounded-full border border-line bg-slate-200 animate-pulse", className)}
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

  // Chỉ render Image khi đã có URL
  if (!currentUrl) {
    return (
      <div
        className={clsx("rounded-full border border-line bg-slate-200 animate-pulse", className)}
        style={{ width: size, height: size }}
      />
    )
  }

  // Chỉ render Image khi ảnh đã được preload xong và URL khớp (không có nhấp nháy)
  const isReadyToRender =
    imageLoadState.isPreloaded && imageLoadState.url === currentUrl

  if (!isReadyToRender) {
    // Hiển thị skeleton pulse trong lúc preload
    return (
      <div className={clsx("relative", className)} style={{ width: size, height: size }}>
        <div
          className="rounded-full border border-line bg-slate-200 animate-pulse"
          style={{ width: size, height: size }}
        />
      </div>
    )
  }

  // Khi ảnh đã preload xong, render Image ngay lập tức (không có nhấp nháy)
  return (
    <div className={clsx("relative", className)} style={{ width: size, height: size }}>
      <Image
        src={imageLoadState.hasError ? "/images/avatar-placeholder.png" : currentUrl}
        alt={alt}
        width={size}
        height={size}
        className="rounded-full border border-line object-cover"
        style={{ width: size, height: size }}
        unoptimized={true}
        loading="eager"
        onError={(e) => {
          // Fallback nếu vẫn lỗi khi render
          const img = e.target as HTMLImageElement
          if (img.src !== "/images/avatar-placeholder.png") {
            img.src = "/images/avatar-placeholder.png"
          }
        }}
      />
    </div>
  )
}

// Memo với comparison function để tránh re-render không cần thiết
export const ConversationFacebookProfilePicture = memo(
  ConversationFacebookProfilePictureComponent,
  (prevProps, nextProps) => {
    // Chỉ re-render khi các props quan trọng thay đổi
    return (
      prevProps.psid === nextProps.psid &&
      prevProps.accessToken === nextProps.accessToken &&
      prevProps.enabled === nextProps.enabled &&
      prevProps.size === nextProps.size &&
      prevProps.alt === nextProps.alt &&
      prevProps.className === nextProps.className
    )
  },
)
