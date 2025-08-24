'use client'

import React from 'react'
import { FacebookVideo } from '@/features/facebook/types'
import { FacebookVideoCard } from './FacebookVideoCard'

type Props = {
  videos: FacebookVideo[]
  selectedUrl?: string
  onSelect: (url?: string, id?: string, filename?: string) => void
  gridClassName?: string
}

export function FacebookVideosList({
  videos,
  selectedUrl,
  onSelect,
  gridClassName = 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-8 gap-2',
}: Props) {
  if (!videos?.length) return null

  const hasSource = videos.some((v) => (v as any).source)

  return (
    <section>
      <h3 className="font-semibold mt-6 mb-2">Videos</h3>
      <div className={gridClassName}>
        {videos.map((v) => {
          const preview = v.picture
          const videoUrl = (v as any).source as string | undefined
          const isSelected = !!selectedUrl && selectedUrl === videoUrl
          return (
            <FacebookVideoCard
              key={v.id}
              id={v.id}
              title={v.title}
              preview={preview}
              durationSec={typeof v.length === 'number' ? Math.round(v.length) : undefined}
              selected={isSelected}
              onClick={() => onSelect(videoUrl ?? undefined, v.id, `video_${v.id}`)}
            />
          )
        })}
      </div>

      {!hasSource && (
        <p className="text-xs text-amber-600 mt-2">
          Mẹo: thêm field <code>source</code> trong API backend để lấy URL video trực tiếp.
        </p>
      )}
    </section>
  )
}
