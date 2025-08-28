"use client"

import React from "react"
import { FacebookAdImage } from "@/features/facebook/types"
import { FacebookImageCard } from "./FacebookImageCard"

type Props = {
  images: FacebookAdImage[]
  selectedUrl?: string
  onSelect: (url?: string, id?: string, filename?: string) => void
  gridClassName?: string
}

export function FacebookImagesList({
  images,
  selectedUrl,
  onSelect,
  gridClassName = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-12 gap-2",
}: Props) {
  if (!images?.length) return null

  return (
    <section>
      <h3 className="font-semibold mb-2">Hình ảnh</h3>
      <div className={gridClassName}>
        {images.map((img) => {
          const thumbUrl = img.url_128 ?? img.url // dùng ảnh nhỏ để hiển thị
          const payloadUrl = img.url ?? img.url_128 ?? "" // ưu tiên URL gốc để patch object_story_spec
          const isSelected = selectedUrl
            ? selectedUrl === img.url || selectedUrl === img.url_128
            : false
          const key = `${img.hash}-${img.url ?? ""}`

          return (
            <FacebookImageCard
              key={key}
              id={img.hash}
              src={thumbUrl}
              alt={img.hash}
              selected={isSelected}
              onClick={() => {
                if (!payloadUrl) return onSelect(undefined)
                // truyền cả url (để set image_url) và hash (để set image_hash) cho layer trên
                onSelect(payloadUrl, img.hash, `image_${img.hash}`)
              }}
            />
          )
        })}
      </div>
    </section>
  )
}
