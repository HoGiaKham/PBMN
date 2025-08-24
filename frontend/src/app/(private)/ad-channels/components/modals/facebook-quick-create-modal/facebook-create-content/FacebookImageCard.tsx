'use client'

import React from 'react'

type FacebookImageCardProps = {
  id: string
  src?: string
  alt?: string
  selected?: boolean
  onClick: () => void
  className?: string
}

/** Thẻ ảnh nhỏ gọn dùng trong grid chọn asset (vuông như video card) */
export function FacebookImageCard({
  id,
  src,
  alt,
  selected = false,
  onClick,
  className = '',
}: FacebookImageCardProps) {
  const hasSrc = Boolean(src)

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      title={alt || id}
      disabled={!hasSrc}
      className={[
        'relative w-full aspect-square border border-gray-400 rounded overflow-hidden focus:outline-none transition',
        selected ? 'ring-2 ring-blue-500' : 'hover:opacity-90',
        !hasSrc ? 'opacity-60 cursor-not-allowed' : '',
        className,
      ].join(' ')}
    >
      {hasSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt || id} className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 bg-gray-200 flex items-center justify-center text-xs text-gray-500">
          No preview
        </div>
      )}

      {/* tag góc dưới phải */}
      <span className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded">
        IMG
      </span>
    </button>
  )
}
