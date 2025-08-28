'use client'

import React from 'react'
import clsx from 'clsx'
import { CircleX, AlertTriangle, Instagram } from 'lucide-react'

type Props = {
  fbEligible: boolean
  igEligible?: boolean
  tooltipText?: string
}

function EligibilityStatusInner({ fbEligible, igEligible, tooltipText }: Props) {
  // Nếu FB và IG đều ok thì ẩn toàn bộ
  if (fbEligible && (igEligible === undefined || igEligible)) return null

  return (
    <div className="mt-1 flex items-center gap-2" title={tooltipText}>
      {/* Chỉ render nếu FB không promotable */}
      {!fbEligible && (
        <span
          className={clsx(
            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.7rem] font-semibold ring-1',
            'bg-red-50 text-red-700 ring-red-200',
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <AlertTriangle className="h-[12px] w-[12px]" />
          Facebook
        </span>
      )}

      {/* Chỉ render nếu IG không promotable */}
      {igEligible === false && (
        <span
          className={clsx(
            'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.7rem] font-semibold ring-1',
            'bg-amber-50 text-amber-700 ring-amber-200',
          )}
          onClick={(e) => e.stopPropagation()}
        >
          <AlertTriangle className="h-[12px] w-[12px]" />
          Instagram
        </span>
      )}
    </div>
  )
}

export const EligibilityStatus = React.memo(EligibilityStatusInner)
