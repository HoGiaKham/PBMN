import React from 'react';
import { flexRender, HeaderGroup, Table } from '@tanstack/react-table';
import clsx from 'clsx';
import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types';

type Props = {
	table: Table<FacebookCampaign>;
	headerGroups: HeaderGroup<FacebookCampaign>[];
	getColStyle: (colId: string) => React.CSSProperties;
};

export default function Header({ table, headerGroups, getColStyle }: Props) {
	return (
		<table className="w-full border-separate border-spacing-0">
			<thead className="sticky top-0 z-10 bg-slate-50 shadow-[inset_0_-1px_0_#e5e7eb]">
				{headerGroups.map((hg) => (
					<tr key={hg.id} className="flex">
						{hg.headers.map((header) => {
							const colStyle = getColStyle(header.column.id);
							return (
								<th
									key={header.id}
									style={colStyle}
									className={clsx(
										'relative select-none whitespace-nowrap border-r border-line px-3 py-2 text-left text-xs font-semibold text-slate-700',
									)}
								>
									{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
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
