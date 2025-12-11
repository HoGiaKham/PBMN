"use client"

import React from "react"

type Props = {
  rowCount?: number
  taskKeys: string[]
}

export default function FacebookAdChannelSkeletonRows({ rowCount = 5, taskKeys }: Props) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, idx) => (
        <tr
          key={`facebook-ad-channel-skeleton-${idx}`}
          className="hover:bg-slate-100 even:bg-slate-100"
        >
          <td className="px-3 py-2 text-center border-r border-b border-line">
            <div className="w-9 h-5 bg-slate-200 rounded-full animate-pulse mx-auto" />
          </td>
          <td className="px-3 py-2 border-r border-b border-line min-w-[180px] max-w-[180px] w-[180px]">
            <div className="h-8 bg-slate-200 rounded animate-pulse w-full max-w-[160px]" />
          </td>
          <td className="px-3 py-2 border-r border-b border-line align-middle min-w-[480px] max-w-[480px] w-[480px]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-slate-200 rounded animate-pulse shrink-0" />
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <div className="h-4 bg-slate-200 rounded animate-pulse w-full max-w-[400px]" />
                <div className="h-3 bg-slate-200 rounded animate-pulse w-full max-w-[300px]" />
              </div>
            </div>
          </td>
          <td className="px-3 py-2 border-r border-b border-line align-middle">
            <div className="h-5 bg-slate-200 rounded-full animate-pulse w-16 mx-auto" />
          </td>
          <td className="px-2 py-2 border-r border-b border-line align-middle">
            <div className="flex justify-center">
              <div className="w-6 h-6 bg-slate-200 rounded-full animate-pulse" />
            </div>
          </td>
          <td className="px-3 py-2 border-r border-b border-line align-middle">
            <div className="flex justify-center">
              <div className="h-5 bg-slate-200 rounded animate-pulse w-20" />
            </div>
          </td>
          <td className="px-3 py-2 border-r border-b border-line align-middle">
            <div className="h-4 bg-slate-200 rounded animate-pulse w-24" />
          </td>
          {taskKeys.map((key) => (
            <td
              key={`facebook-ad-channel-skeleton-${idx}-${key}`}
              className="px-6 py-2 border-r border-b border-line text-center"
            >
              <div className="h-5 bg-slate-200 rounded animate-pulse w-12 mx-auto" />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}
