"use client"

import type { FacebookLocation } from "@/features/facebook/types"
import React, { useMemo } from "react"
import clsx from "clsx"

type Props = {
  results: FacebookLocation[]
  onInclude?: (item: FacebookLocation) => void
  onExclude?: (item: FacebookLocation) => void
  noResultsText?: string
}

export const locationTypeMap: Record<string, string> = {
  city: "Thành phố",
  subcity: "Quận/Huyện",
  region: "Vùng/miền",
  country: "Quốc gia",
  zip: "Mã bưu điện",
  neighborhood: "Khu vực lân cận",
}

export default function GeoLocationResultList({
  results,
  onInclude,
  onExclude,
  noResultsText = "Không có kết quả",
}: Props) {
  const list = useMemo(() => {
    return results.map((item, i) => (
      <li
        key={`${item.key}-${i}`}
        className={clsx(
          "flex items-center justify-between rounded pl-2 pr-1 py-1 gap-4 cursor-pointer",
          "hover:bg-gray-50",
        )}
      >
        <div className="flex-1 truncate flex items-center gap-1">
          <span className="font-medium text-[0.8rem]">{item.name}</span>
          {item.country_name && (
            <>
              <span className="mx-1 inline-block h-1 w-1 rounded-full bg-slate-400" />
              <span className="text-[11px] text-slate-500">{item.country_name}</span>
            </>
          )}
          {item.type && (
            <>
              <span className="mx-1 inline-block h-1 w-1 rounded-full bg-slate-400" />
              <span className="text-[11px] text-slate-500">
                {locationTypeMap[item.type] ?? item.type}
              </span>
            </>
          )}
        </div>

        <div className="flex gap-2">
          <button
            className="rounded bg-green-100 px-2 py-1 text-[11px] font-semibold text-green-800 hover:bg-green-200"
            onClick={() => onInclude?.(item)}
          >
            Bao gồm
          </button>
          <button
            className="rounded bg-red-100 px-2 py-1 text-[11px] font-semibold text-red-800 hover:bg-red-200"
            onClick={() => onExclude?.(item)}
          >
            Loại trừ
          </button>
        </div>
      </li>
    ))
  }, [results, onInclude, onExclude])

  return (
    <div className="absolute left-0 right-0 top-full mt-2 z-[101] w-full rounded-md border border-line bg-white shadow-lg">
      <div className="max-h-72 overflow-auto custom-scrollbar p-1">
        {!results || results.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-slate-500">{noResultsText}</p>
        ) : (
          <ul className="text-sm text-slate-900">{list}</ul>
        )}
      </div>
    </div>
  )
}
