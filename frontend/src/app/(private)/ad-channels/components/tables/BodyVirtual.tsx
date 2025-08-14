import React from "react";
import { flexRender, Row, Table } from "@tanstack/react-table";
import clsx from "clsx";
import { FacebookCampaign } from "@/features/marketing/facebook-campaign/types";

type VirtualItem = { key: string | number; index: number; size: number; start: number };

type Props = {
  table: Table<FacebookCampaign>;
  virtualRows: VirtualItem[];
  totalSize: number;
  getColStyle: (colId: string) => React.CSSProperties;
  /** nếu dùng @tanstack/react-virtual với measureElement, truyền hàm này vào */
  measureElement?: (el: Element) => void;
};

export default function BodyVirtual({
  table,
  virtualRows,
  totalSize,
  getColStyle,
  measureElement,
}: Props) {
  return (
    <div style={{ height: totalSize }} className="relative" role="table" aria-label="campaign-body">
      <div className="absolute left-0 top-0 w-full" style={{ height: totalSize }} role="rowgroup">
        {virtualRows.map((vr) => {
          const row: Row<FacebookCampaign> = table.getRowModel().rows[vr.index];

          return (
            <div
              key={row.id}
              role="row"
              ref={measureElement as any} // cho phép virtualizer đo chiều cao thực tế
              className="absolute left-0 right-0 flex items-stretch"
              style={{
                transform: `translateY(${vr.start}px)`,
                height: vr.size, // giờ có tác dụng vì là div, không phải tr
              }}
            >
              {row.getVisibleCells().map((cell) => {
                const colStyle = getColStyle(cell.column.id);
                return (
                  <div
                    key={cell.id}
                    role="cell"
                    style={colStyle}
                    className={clsx(
                      "whitespace-nowrap overflow-hidden text-ellipsis border-b border-r border-line px-3 py-2 text-sm",
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
