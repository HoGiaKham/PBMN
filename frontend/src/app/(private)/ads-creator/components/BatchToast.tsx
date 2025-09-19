"use client"

import Link from "next/link"
import React from "react"

type BatchToastProps = {
  batchId: number
  onClose?: () => void
}

export const BatchToast: React.FC<BatchToastProps> = ({ batchId, onClose }) => {
  return (
    <div
      className="fixed left-0 right-0 bottom-0 top-0 bg-black/50 flex items-center justify-center z-[1001]"
      onClick={onClose} // click vào overlay thì close
    >
      <div
        className="bg-white border border-gray-200 rounded-lg shadow-lg p-4 w-[300px] h-[200px]"
        onClick={(e) => e.stopPropagation()} // chặn close khi click vào box
      >
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="font-medium text-gray-900">Yêu cầu tạo quảng cáo đã được tạo thành công</p>
            <p className="text-sm text-gray-600">
              Batch <strong>#{batchId}</strong> đã được đưa vào hàng chờ xử lý.
            </p>
            <Link
              href={`/batches/${batchId}`}
              className="text-blue-600 text-sm font-medium hover:underline"
            >
              Xem chi tiết
            </Link>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="ml-3 text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
