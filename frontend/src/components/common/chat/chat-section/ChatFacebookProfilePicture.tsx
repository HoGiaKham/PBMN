"use client"

import clsx from "clsx"
import Image from "next/image"
import { memo, useRef, useEffect, useState } from "react"

interface ChatFacebookProfilePictureProps {
  src?: string | null
  alt?: string
  size?: number
  className?: string
  fallbackText?: string
}

/**
 * Component ChatFacebookProfilePicture với preload logic để tránh nhấp nháy
 * Sử dụng cho cả ChatMessagesHeader và ChatMessageItem
 * Đồng bộ với FacebookProfilePicture trong conversation-sidebar
 */
function ChatFacebookProfilePictureComponent({
  src,
  alt = "Avatar",
  size = 44,
  className,
  fallbackText,
}: ChatFacebookProfilePictureProps) {
  // Ref để track URL đã load để tránh reset state khi re-render
  const loadedUrlRef = useRef<string | null>(null)
  // Ref để lưu preload image element
  const preloadImageRef = useRef<HTMLImageElement | null>(null)
  // State để trigger re-render khi ảnh preload xong
  const [imageLoadState, setImageLoadState] = useState<{
    isPreloaded: boolean
    hasError: boolean
    url: string | null
  }>({
    isPreloaded: false,
    hasError: false,
    url: null,
  })

  const currentUrl = src || null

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
    } else if (currentUrl === null) {
      // Nếu không có URL, reset state
      loadedUrlRef.current = null
      setImageLoadState({
        isPreloaded: true,
        hasError: true,
        url: null,
      })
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

  // Nếu không có URL hoặc đã error, hiển thị fallback
  if (
    !currentUrl ||
    (imageLoadState.isPreloaded && imageLoadState.hasError && imageLoadState.url === currentUrl)
  ) {
    return (
      <div
        className={clsx(
          "rounded-full bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center text-white font-bold shrink-0",
          className,
        )}
        style={{ width: size, height: size, fontSize: size * 0.4 }}
      >
        {fallbackText?.charAt(0)?.toUpperCase() || "U"}
      </div>
    )
  }

  // Chỉ render Image khi ảnh đã được preload xong và URL khớp (không có nhấp nháy)
  const isReadyToRender = imageLoadState.isPreloaded && imageLoadState.url === currentUrl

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
        src={currentUrl}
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
export const ChatFacebookProfilePicture = memo(
  ChatFacebookProfilePictureComponent,
  (prevProps, nextProps) => {
    return (
      prevProps.src === nextProps.src &&
      prevProps.alt === nextProps.alt &&
      prevProps.size === nextProps.size &&
      prevProps.className === nextProps.className &&
      prevProps.fallbackText === nextProps.fallbackText
    )
  },
)
