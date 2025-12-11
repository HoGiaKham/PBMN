"use client"

import type { Channel } from "@/features/channel/types"
import Image from "next/image"
import { getFacebookPictureUrl } from "@/lib/server/getFacebookPublic"

interface AvatarGroupChannelChatProps {
  items: Channel[]
}

export default function AvatarGroupChannelChat({ items }: AvatarGroupChannelChatProps) {
  const maxDisplay = 3
  const displayItems = items.slice(0, maxDisplay)
  const extraCount = items.length - maxDisplay

  if (!items || items.length === 0) {
    return (
      <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-gray-200">
        <Image
          src="/images/avatar-placeholder.png"
          alt="Avatar placeholder"
          width={40}
          height={40}
          className="object-cover w-full h-full rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="flex items-center">
      {displayItems.map((item, index) => (
        <div
          key={item.providerId}
          className={`w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-gray-200 ${
            index !== 0 ? "-ml-3" : ""
          }`}
        >
          <Image
            src={getFacebookPictureUrl(item.providerId)}
            alt={`${item.providerId} avatar`}
            width={40}
            height={40}
            className="object-cover w-full h-full rounded-full"
          />
        </div>
      ))}

      {extraCount > 0 && (
        <div
          className={`w-10 h-10 flex items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-700 border-2 border-white -ml-3`}
        >
          +{extraCount}
        </div>
      )}
    </div>
  )
}

export function AvatarGroupChannelChatCompact({ items }: AvatarGroupChannelChatProps) {
  const maxDisplay = 2
  const displayItems = items.slice(0, maxDisplay)
  const extraCount = items.length - maxDisplay

  if (!items || items.length === 0) {
    return (
      <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-gray-200">
        <Image
          src="/images/avatar-placeholder.png"
          alt="Avatar placeholder"
          width={40}
          height={40}
          className="object-cover w-full h-full rounded-full"
        />
      </div>
    )
  }

  return (
    <div className="flex items-center">
      {displayItems.map((item, index) => (
        <div
          key={item.providerId}
          className={`w-10 h-10 rounded-full overflow-hidden border-2 border-white bg-gray-200 ${
            index !== 0 ? "-ml-5" : ""
          }`}
        >
          <Image
            src={getFacebookPictureUrl(item.providerId)}
            alt={`${item.providerId} avatar`}
            width={40}
            height={40}
            className="object-cover w-full h-full rounded-full"
          />
        </div>
      ))}

      {extraCount > 0 && (
        <div
          className={`w-10 h-10 flex items-center justify-center rounded-full bg-gray-300 text-sm font-semibold text-gray-700 border-2 border-white -ml-5`}
        >
          +{extraCount}
        </div>
      )}
    </div>
  )
}
