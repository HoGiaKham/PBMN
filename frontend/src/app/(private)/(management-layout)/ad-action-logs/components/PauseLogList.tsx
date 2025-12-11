"use client"

import type { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import { LuCircleCheck, LuCircleX, LuFileText } from "react-icons/lu"

type Props = {
  log: AdActionLog
}

/** Hiển thị 1 dòng quảng cáo */
function AdRow({ ad }: { ad: any }) {
  return (
    <li className="flex items-center justify-between border-b border-line py-2 px-3 text-sm last:border-b-0">
      <div className="flex items-center">
        <LuFileText size={14} className="mr-2 text-slate-500" />
        <span className="font-mono">{ad.id}</span>
      </div>

      {ad.status === "SUCCESS" ? (
        <span className="inline-flex items-center text-green-600 text-xs">
          <LuCircleCheck size={14} className="mr-1" /> Thành công
        </span>
      ) : (
        <span className="inline-flex items-center text-red-600 text-xs">
          <LuCircleX size={14} className="mr-1" />
          {ad.error || "Thất bại"}
        </span>
      )}
    </li>
  )
}

/** Danh sách log Pause Ads */
export default function PauseLogList({ log }: Props) {
  const { response, error } = log
  const ads = response || []

  return (
    <div className="text-sm">
      {/* Danh sách ads bị tạm dừng */}
      <ul className="divide-y divide-line border border-line rounded">
        {ads.map((ad: any) => (
          <AdRow key={ad.id} ad={ad} />
        ))}
      </ul>

      {/* Box tổng lỗi */}
      {error?.errors?.length > 0 && (
        <div className="mt-4 p-3 border border-red-300 bg-red-50 rounded text-sm text-red-700">
          <p className="font-medium mb-1">Danh sách lỗi</p>
          <ul className="list-disc ml-5 space-y-1 text-xs">
            {error.errors.map((e: any, i: number) => (
              <li key={i}>
                Quảng cáo <span className="font-mono">{e.adId}</span>: {e.error || "Thất bại"}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
