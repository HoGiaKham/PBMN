'use client';

import React from 'react';
import { flexRender, HeaderGroup } from '@tanstack/react-table';
import clsx from 'clsx';

type Props<T extends object> = {
  headerGroups: HeaderGroup<T>[];
  getColStyle: (colId: string) => React.CSSProperties;
};

export default function Header<T extends object>({ headerGroups, getColStyle }: Props<T>) {
  return (
    <table className="w-full border-separate border-spacing-0">
      <thead className="sticky top-0 z-10 bg-slate-50">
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
                    'border-b border-r border-line px-3 py-2 text-left text-[0.9rem] font-semibold text-slate-700'
                  )}
                >
                  <div className="leading-snug">
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </div>

                  {header.column.getCanResize?.() !== false && (
                    <div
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
  );
}
