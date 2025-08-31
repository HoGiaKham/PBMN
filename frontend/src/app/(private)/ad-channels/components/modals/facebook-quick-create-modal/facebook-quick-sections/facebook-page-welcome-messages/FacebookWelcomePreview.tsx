"use client"

import Image from "next/image"
import { WelcomeMessageState } from "./useWelcomeMessageState"
import { PageWelcomeMessageMode } from "./type"

type Props = {
  state: WelcomeMessageState
}

export default function FacebookWelcomePreview({ state }: Props) {
  const { mode, greeting, selectedImage, imageTitle, imageCaption } = state

  return (
    <div className="w-[50%] py-4 pr-6 pl-4">
      <div className="bg-primary-bg h-full w-full rounded-df p-6 flex flex-col gap-4">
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
  )
}
