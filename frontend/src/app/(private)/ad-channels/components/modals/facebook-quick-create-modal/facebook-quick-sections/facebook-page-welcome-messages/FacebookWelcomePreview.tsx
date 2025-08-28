// components/FacebookWelcomePreview.tsx
"use client"

import Image from "next/image"
import React from "react"

type Props = {
  greeting: string
  imageUrl?: string
  imageTitle?: string
  imageCaption?: string
  showPhone?: boolean
  className?: string
}

export default function FacebookWelcomePreview({
  greeting,
  imageUrl,
  imageTitle,
  imageCaption,
  showPhone,
  className,
}: Props) {
  return (
    <div className={`w-[55%] p-4 ${className || ""}`}>
      <div className="bg-primary-bg h-full w-full rounded-df p-6 flex flex-col gap-4">
        {/* Greeting */}
        <div className="text-sm whitespace-pre-line">{greeting}</div>

        {/* Image */}
        {imageUrl && (
          <div className="border rounded overflow-hidden">
            <Image
              src={imageUrl}
              alt={imageTitle || "preview"}
              className="w-full object-cover"
              unoptimized
            />
            {(imageTitle || imageCaption) && (
              <div className="p-2">
                {imageTitle && <div className="font-medium">{imageTitle}</div>}
                {imageCaption && <div className="text-xs text-gray-600">{imageCaption}</div>}
              </div>
            )}
          </div>
        )}

        {/* Phone */}
        {showPhone && (
          <div className="text-sm text-gray-700">
            📞 Số điện thoại doanh nghiệp sẽ hiển thị tại đây
          </div>
        )}
      </div>
    </div>
  )
}
