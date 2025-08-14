'use client'

import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types';
import {
  ColumnDef,
  getCoreRowModel,
  useReactTable,
  VisibilityState,
} from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import BodyVirtual from './BodyVirtual';
import ColumnPickerModalSimple from './ColumnPickerModal';
import { makeCampaignColumns } from './columns';
import Header from './Header';

type DataLike = FacebookCampaign[] | { items: FacebookCampaign[]; hasMore?: boolean };

export type CampaignTableProps = {
  data: DataLike | null | undefined;
  hasMore?: boolean;
  isFetchingMore?: boolean;
  onLoadMore?: () => void | Promise<any>;
  onNameClick?: (row: FacebookCampaign) => void;
  mapItem?: (raw: any) => FacebookCampaign;
};

export default function CampaignTable({
  data,
  hasMore: hasMoreProp,
  isFetchingMore = false,
  onLoadMore,
  onNameClick,
  mapItem,
}: CampaignTableProps) {
  // ===== data chuẩn hóa
  const items: FacebookCampaign[] = useMemo(() => {
    const raw = Array.isArray(data) ? data : (data?.items ?? []);
    return mapItem ? raw.map(mapItem) : raw;
  }, [data, mapItem]);

  const hasMore =
    typeof hasMoreProp === 'boolean'
      ? hasMoreProp
      : (Array.isArray(data) ? false : !!data?.hasMore);

  const [rows, setRows] = useState<FacebookCampaign[]>([]);
  useEffect(() => setRows(items), [items]);

  // ===== visibility + highlight
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    effective_status: false,
    objective: false,
    buying_type: false,
    bid_strategy: false,
    daily_budget: false,
    lifetime_budget: false,
    budget_remaining: false,
    start_time: false,
    stop_time: false,
    updated_time: true,
  });
 
  // ===== table instance
  const [columns] = useState<ColumnDef<FacebookCampaign>[]>(() =>
    makeCampaignColumns({
      onNameClick,
      // revealGroup: (g) => revealColumns(g),
    })
  );

  const table = useReactTable({
    data: rows,
    columns,
    columnResizeMode: 'onChange',
    getCoreRowModel: getCoreRowModel(),
    state: { columnVisibility },
    onColumnVisibilityChange: setColumnVisibility,
  });

  // ===== scroll container + virtualizer
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => containerRef.current,
    estimateSize: () => 60,
    getItemKey: (i) => rows[i].id,
    overscan: 8,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !onLoadMore) return;
    const onScroll = () => {
      const threshold = 600;
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (distance < threshold && hasMore && !isFetchingMore) onLoadMore();
    };
    el.addEventListener('scroll', onScroll);
    return () => el.removeEventListener('scroll', onScroll);
  }, [onLoadMore, hasMore, isFetchingMore]);

  // ===== helpers
  const getColStyle = (colId: string): React.CSSProperties => {
    const size = table.getColumn(colId)?.getSize?.() ?? 150;
    return { width: size, minWidth: size, maxWidth: size };
  };

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  return (
    <div className="flex h-[75vh] flex-col overflow-hidden rounded-lg border border-line bg-white">

      {/* Toolbar nhỏ phía trên */}
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <div className="text-sm font-medium text-slate-700">
          Campaigns
        </div>
        <ColumnPickerModalSimple
          // columns={CAMPAIGN_COLUMNS}          // mảng phẳng
          // columnVisibility={visibility}       // state hiện tại
          // onChange={setVisibility}            // cập nhật
          triggerText="Tùy chỉnh cột"
        />
      </div>

      <div ref={containerRef} className="relative h-full overflow-auto">
        <Header
          table={table}
          headerGroups={table.getHeaderGroups()}
          getColStyle={getColStyle}
        />
        <BodyVirtual
          table={table}
          virtualRows={virtualRows as any}
          totalSize={totalSize}
          getColStyle={getColStyle}
        />
      </div>

      <div className="bg-slate-50 px-3 py-2 text-left text-xs text-gray-500 font-medium">
        {isFetchingMore
          ? 'Loading more...'
          : hasMore && onLoadMore
            ? 'Scroll to load more'
            : `Total ${rows.length.toLocaleString()} rows`}
      </div>
    </div>
  );
}
