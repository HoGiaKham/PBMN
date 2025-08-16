import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { useVirtualizer } from '@tanstack/react-virtual';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveTableConfig } from '../../../provider.active-config';
import TableConfigDropdown from '../../dropdowns/TableConfigDropdown';
import TableCOnfigModal from '../../modals/TableConfigModal';
import BodyVirtual from '../BodyVirtual';
import Header from '../Header';
import { TableConfig } from '@/features/table-config/types';
import { makeColumnsForCampaign } from '../generate-columns/generate-columns';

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
  const { activeConfig, refetch } = useActiveTableConfig();

  const items: FacebookCampaign[] = useMemo(() => {
    const raw = Array.isArray(data) ? data : (data?.items ?? []);
    return mapItem ? raw.map(mapItem) : raw;
  }, [data, mapItem]);

  const hasMore = typeof hasMoreProp === 'boolean' ? hasMoreProp : (Array.isArray(data) ? false : !!data?.hasMore);

  const [rows, setRows] = useState<FacebookCampaign[]>([]);
  useEffect(() => setRows(items), [items]);

  const columns = useMemo(() => {
    return makeColumnsForCampaign({ onNameClick, activeConfig })
  }, [onNameClick, activeConfig])

  const table = useReactTable({
    data: rows,
    columns,
    columnResizeMode: 'onChange',
    getCoreRowModel: getCoreRowModel(),
  });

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

  const handleChangeActiveConfig = (cfg: TableConfig): void => {
    refetch()
  };

  const getColStyle = (colId: string): React.CSSProperties => {
    const size = table.getColumn(colId)?.getSize?.() ?? 150;
    return { width: size, minWidth: size, maxWidth: size };
  };

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  return (
    <div className="flex h-[75vh] flex-col overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <div className="text-sm font-semibold text-slate-700">
          Danh sách chiến dịch
        </div>
        <div className="flex items-center gap-2">
          <TableConfigDropdown onChange={handleChangeActiveConfig} />
          <TableCOnfigModal />
        </div>
      </div>

      <div ref={containerRef} className="relative h-full overflow-auto custom-scrollbar">
        <Header
          headerGroups={table.getHeaderGroups()}
          getColStyle={getColStyle}
        />
        <BodyVirtual
          table={table}
          virtualRows={virtualRows as any}
          totalSize={totalSize}
          getColStyle={getColStyle}
        // measureElement={measureElement}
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
