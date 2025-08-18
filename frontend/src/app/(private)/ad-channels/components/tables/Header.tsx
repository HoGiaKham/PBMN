'use client';

import React from 'react';
import { flexRender, HeaderGroup } from '@tanstack/react-table';
import clsx from 'clsx';

type Props<T extends object> = {
  headerGroups: HeaderGroup<T>[];
  getColStyle: (colId: string) => React.CSSProperties;
  // drag props gắn lên wrapper sticky
  dragScrollProps?: React.HTMLAttributes<HTMLDivElement>;
};

export default function Header<T extends object>({
  headerGroups,
  getColStyle,
  dragScrollProps,
}: Props<T>) {
  return (
    <div
      {...dragScrollProps}
      className={clsx(
        'sticky top-0 z-20',
        dragScrollProps?.className
      )}
    >
      <table className="min-w-max border-separate border-spacing-0 bg-slate-50/95 border-b border-line backdrop-blur supports-[backdrop-filter]:bg-slate-50/80">
        <thead>
          {headerGroups.map(hg => (
            <tr key={hg.id} className="flex">
              {hg.headers.map(header => {
                const colStyle = getColStyle(header.column.id);
                return (
                  <th
                    key={header.id}
                    style={colStyle}
                    className={clsx(
                      'relative select-none whitespace-normal break-words',
                      'border-r border-line px-3 py-2 text-left text-[0.9rem] font-semibold text-slate-700'
                    )}
                  >
                    <div className="leading-snug">
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </div>

                    {header.column.getCanResize?.() !== false && (
                      <div
                        data-no-drag // giữ để không kích hoạt drag khi resize
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        className={clsx(
                          'absolute right-0 top-0 h-full w-1.5 cursor-col-resize touch-none',
                          header.column.getIsResizing() ? 'bg-black/10' : 'bg-transparent'
                        )}
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
      </table>
    </div>
  );
}
