"use client"

import React from "react"
import { flexRender, type Row, type Table } from "@tanstack/react-table"
import clsx from "clsx"
import type { ColMeta } from "./generate-columns/generate-columns"

type VirtualItem = {
  key: string | number
  index: number
  size: number
  start: number
}

type Props<T extends object> = {
  table: Table<T>
  virtualRows: VirtualItem[]
  totalSize: number
  getColStyle: (colId: string) => React.CSSProperties
  measureElement?: (el: Element | null) => void
}

export default function BodyVirtual<T extends object>({
  table,
  virtualRows,
  totalSize,
  getColStyle,
  measureElement,
}: Props<T>) {
  return (
    <div style={{ height: totalSize }} className="relative" role="table" aria-label="virtual-body">
      <div className="absolute left-0 top-0 w-full" style={{ height: totalSize }} role="rowgroup">
        {virtualRows.map((vr) => {
          const row: Row<T> = table.getRowModel().rows[vr.index]

          return (
            <div
              key={row.id}
              role="row"
              ref={(el) => measureElement?.(el)}
              className="absolute left-0 right-0 flex items-stretch"
              style={{
                transform: `translateY(${vr.start}px)`,
                height: vr.size,
              }}
            >
              {row.getVisibleCells().map((cell) => {
                const colStyle = getColStyle(cell.column.id)
                const meta = cell.column.columnDef.meta as ColMeta<T> | undefined
                const metaClass = meta?.className

                return (
                  <div
                    key={cell.id}
                    role="cell"
                    style={colStyle}
                    className={clsx(
                      "whitespace-nowrap overflow-hidden text-ellipsis",
                      "border-b border-r border-line px-3 py-2 text-[0.875rem] text-slate-700 font-medium tracking-[-0.02em]",
                      metaClass,
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
