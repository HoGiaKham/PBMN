"use client"

import { FacebookLocation } from "@/features/facebook/types"
import clsx from "clsx"
import { MapPinCheckInside, MapPinXInside } from "lucide-react"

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
    ...include.map((l) => ({ ...l, status: "include" as const })),
    ...exclude.map((l) => ({ ...l, status: "exclude" as const })),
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
          <div className="flex-1 text-left text-[0.8rem] select-none">
            {loc.name} - {loc.key} - {loc.type}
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
