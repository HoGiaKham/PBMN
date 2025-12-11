"use client"

import type { FacebookLocation } from "@/features/facebook/types"
import clsx from "clsx"
import {
  LuMapPinCheckInside as MapPinCheckInside,
  LuMapPinXInside as MapPinXInside,
} from "react-icons/lu"
import { locationTypeMap } from "./FacebookLocationResultList"

type Props = {
  include: FacebookLocation[]
  exclude: FacebookLocation[]
  onInclude: (loc: FacebookLocation) => void
  onExclude: (loc: FacebookLocation) => void
  onRemove: (loc: FacebookLocation) => void
}

export default function FacebookGeoLocationList({
  include,
  exclude,
  onInclude,
  onExclude,
  onRemove,
}: Props) {
  // Gộp lại danh sách, đánh dấu trạng thái
  const allLocations: (FacebookLocation & { status: "include" | "exclude" })[] = [
    ...(include ?? []).map((l) => ({ ...l, status: "include" as const })),
    ...(exclude ?? []).map((l) => ({ ...l, status: "exclude" as const })),
  ]

  return (
    <ul className="space-y-1.5">
      {allLocations.map((loc, i) => (
        <li
          key={`${loc.status}-${loc.type}-${loc.key}-${i}`}
          className={clsx("flex items-center justify-between gap-2.5")}
        >
          {loc.status === "include" ? (
            <button
              className="w-[28px] h-[28px] min-w-[28px] min-h-[28px] flex items-center justify-center rounded bg-green-100 p-0 text-xs text-green-700 hover:bg-green-200"
              onClick={() => onExclude(loc)}
            >
              <MapPinCheckInside size={18} />
            </button>
          ) : (
            <button
              className="w-[28px] h-[28px] min-w-[28px] min-h-[28px] flex items-center justify-center rounded bg-red-100 p-0 text-xs text-red-700 hover:bg-red-200"
              onClick={() => onInclude(loc)}
            >
              <MapPinXInside size={18} />
            </button>
          )}
          <div className="flex-1 truncate flex items-center gap-1">
            <span className="font-medium text-[0.8rem]">{loc.name}</span>
            {loc.key && (
              <>
                <span className="mx-1 inline-block h-1 w-1 rounded-full bg-slate-400" />
                <span className="text-[11px] text-slate-500">{loc.key}</span>
              </>
            )}
            {loc.country_name && (
              <>
                <span className="mx-1 inline-block h-1 w-1 rounded-full bg-slate-400" />
                <span className="text-[11px] text-slate-500">{loc.country_name}</span>
              </>
            )}
            {loc.type && (
              <>
                <span className="mx-1 inline-block h-1 w-1 rounded-full bg-slate-400" />
                <span className="text-[11px] text-slate-500">
                  {locationTypeMap[loc.type] ?? loc.type}
                </span>
              </>
            )}
          </div>
          <button
            className="rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-gray-200"
            onClick={() => onRemove(loc)}
          >
            Xoá
          </button>
        </li>
      ))}
    </ul>
  )
}
