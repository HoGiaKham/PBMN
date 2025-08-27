'use client'

import { formatDuration } from '@/lib/server/formatDuration'
import React from 'react'

type FbVideoCardProps = {
  id: string
  title?: string
  preview?: string
  durationSec?: number
  selected?: boolean
  onClick: () => void
  className?: string
}

export function FacebookVideoCard({
  id,
  title,
  preview,
  durationSec,
  selected = false,
  onClick,
  className = '',
}: FbVideoCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={title || id}
      className={[
        'relative w-full aspect-square border border-gray-400 rounded overflow-hidden focus:outline-none transition',
        selected ? 'ring-2 ring-primary' : 'hover:opacity-90',
        className,
      ].join(' ')}
    >
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt={title || id}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gray-200 flex items-center justify-center text-xs text-gray-500">
          No thumbnail
        </div>
      )}

      <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded">
        {formatDuration(durationSec)}
      </span>
    </button>
  )
}
