"use client"

import clsx from "clsx"
import { AlertTriangle } from "lucide-react"
import React from "react"

type Props = {
  fbEligible: boolean
  igEligible?: boolean
}

function EligibilityStatusInner({ fbEligible, igEligible }: Props) {
  // Nếu FB và IG đều ok thì ẩn toàn bộ
  if (fbEligible && (igEligible === undefined || igEligible)) return null

  return (
    <div className="mt-1 flex items-center gap-2">
      {/* Chỉ render nếu FB không promotable */}
      {!fbEligible && (
        <span
          className={clsx(
            "inline-flex items-center gap-1 px-1.5 py-0.5 text-[0.7rem] font-medium ring-1",
            "bg-red-50 text-red-700 ring-red-200",
          )}
          title="Không thể chạy quảng cáo"
        >
          <AlertTriangle className="h-[12px] w-[12px]" />
          Facebook
        </span>
      )}

      {/* Chỉ render nếu IG không promotable */}
      {igEligible === false && (
        <span
          className={clsx(
            "inline-flex items-center gap-1 px-1.5 py-0.5 text-[0.7rem] font-medium ring-1",
            "bg-amber-50 text-amber-700 ring-amber-200",
          )}
          title="Không thể dùng bài viết này cho quảng cáo trên Instagram"
        >
          <AlertTriangle className="h-[12px] w-[12px]" />
          Instagram
        </span>
      )}
    </div>
  )
}

export const EligibilityStatus = React.memo(EligibilityStatusInner)
