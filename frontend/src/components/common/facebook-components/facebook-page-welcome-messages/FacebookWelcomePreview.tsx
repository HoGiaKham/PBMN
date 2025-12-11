"use client"

import Image from "next/image"
import type { WelcomeMessageState } from "./useWelcomeMessageState"
import { PageWelcomeMessageMode } from "./type"

type Props = {
  state: WelcomeMessageState
}

export default function FacebookWelcomePreview({ state }: Props) {
  const { mode, greeting, selectedImage, imageTitle, imageCaption } = state

  return (
    <div className="w-[50%] py-4 px-3 relative overflow-hidden">
      <div className="relative overflow-hidden bg-primary-bg h-full w-full rounded-df p-6 flex flex-col gap-4">
        <div
          className="absolute inset-0 z-0"
          style={{
            background: "#ffffff",
            backgroundImage: `radial-gradient(circle at top center,rgba(70, 130, 180, 0.5),transparent 70%)`,
            filter: "blur(80px)",
            backgroundRepeat: "no-repeat",
          }}
        />
        <div className="relative">
          {/* Greeting */}
          {greeting && <div className="text-sm whitespace-pre-line">{greeting}</div>}

          {/* IMAGE MODE */}
          {mode === PageWelcomeMessageMode.TEXT_AND_IMAGE && selectedImage?.url && (
            <div className="border rounded overflow-hidden">
              <Image
                src={selectedImage.url}
                alt={imageTitle || "preview"}
                className="w-full object-cover"
                unoptimized
                width={400}
                height={300}
              />
              {(imageTitle || imageCaption) && (
                <div className="p-2">
                  {imageTitle && <div className="font-medium">{imageTitle}</div>}
                  {imageCaption && <div className="text-xs text-gray-600">{imageCaption}</div>}
                </div>
              )}
            </div>
          )}

          {/* VIDEO MODE */}
          {mode === PageWelcomeMessageMode.TEXT_AND_VIDEO && (
            <div className="border rounded bg-black text-white h-48 flex items-center justify-center text-sm">
              🎬 Video preview placeholder
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
