import React from 'react';
import { ColumnDef } from '@tanstack/react-table';
import clsx from 'clsx';
import { FacebookCampaign, CampaignStatus } from '@/features/marketing/facebook-campaign/types';
import { formatCurrency, formatDate } from '@/lib';
import { TableConfig } from '@/features/table-config/types';

type MakeColumnsArgs = {
	activeConfig: TableConfig | null;
	onNameClick?: (row: FacebookCampaign) => void;
	// revealGroup: (g: GroupKey, opts?: { only?: boolean }) => void;
};

export function makeCampaignColumns({ activeConfig, onNameClick }: MakeColumnsArgs): ColumnDef<FacebookCampaign>[] {
	// 	if (!activeConfig) return [];
	// 	const visibleColumns: ColumnDef<FacebookCampaign>[] = activeConfig?.columns?.map(col=> {
	// dataMapping.find(item=> item.id === col.)
	// 		return 
	// 	})
	return [
		{
			id: 'campaign',
			header: 'Campaign',
			accessorKey: 'name',
			size: 360,
			minSize: 360,
			cell: ({ row, getValue }) => {
				const s = row.original.status as CampaignStatus | undefined;
				const dotClass =
					s === CampaignStatus.ACTIVE ? 'bg-green-500'
						: s === CampaignStatus.PAUSED ? 'bg-amber-500'
							: 'bg-gray-400';

				return (
					<div className="flex items-center gap-4 w-full">
						<span className={clsx('ml-2 h-2 w-2 min-h-2 min-w-2 rounded-full', dotClass)} />
						<div className="flex flex-col w-full">
							<button
								onClick={() => { onNameClick?.(row.original); }}
								className="cursor-pointer text-left pr-8 truncate overflow-hidden w-full font-semibold text-gray-900 hover:underline"
								title="Open campaign"
							>
								{String(getValue() ?? '-')}
							</button>
							<span className="text-xs text-gray-500">{row.original.id}</span>
						</div>
					</div>
				);
			},
		},
		{
			id: 'status',
			header: 'Status',
			accessorKey: 'status',
			size: 130,
			cell: (ctx) => {
				const v = String((ctx.getValue() as CampaignStatus | undefined) ?? '-');
				const cls =
					v === CampaignStatus.ACTIVE ? 'bg-green-100'
						: v === CampaignStatus.PAUSED ? 'bg-amber-100'
							: 'bg-gray-100';
				return <span className={clsx('rounded-lg px-2 py-0.5 text-xs', cls)}>{v}</span>;
			},
		},
		{ id: 'effective_status', header: 'Effective', accessorKey: 'effective_status', size: 130, cell: (c) => String(c.getValue() ?? '-') },
		{ id: 'objective', header: 'Objective', accessorKey: 'objective', size: 160, cell: (c) => String(c.getValue() ?? '-') },
		{ id: 'buying_type', header: 'Buying', accessorKey: 'buying_type', size: 140, cell: (c) => String(c.getValue() ?? '-') },
		{ id: 'bid_strategy', header: 'Bid Strategy', accessorKey: 'bid_strategy', size: 180, cell: (c) => String(c.getValue() ?? '-') },

		// Budget group
		{
			id: 'daily_budget', header: 'Daily Budget', accessorKey: 'daily_budget', size: 160,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show budget columns">
					{formatCurrency(c.getValue() as string | null)}
				</button>
			)
		},
		{
			id: 'lifetime_budget', header: 'Lifetime Budget', accessorKey: 'lifetime_budget', size: 170,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show budget columns">
					{formatCurrency(c.getValue() as string | null)}
				</button>
			)
		},
		{
			id: 'budget_remaining', header: 'Remaining', accessorKey: 'budget_remaining', size: 150,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show budget columns">
					{formatCurrency(c.getValue() as string | null)}
				</button>
			)
		},

		// Timing group
		{
			id: 'start_time', header: 'Start', accessorKey: 'start_time', size: 160,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show timing columns">
					{formatDate(c.getValue() as string | null)}
				</button>
			)
		},
		{
			id: 'stop_time', header: 'Stop', accessorKey: 'stop_time', size: 160,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show timing columns">
					{formatDate(c.getValue() as string | null)}
				</button>
			)
		},
		{
			id: 'updated_time', header: 'Updated', accessorKey: 'updated_time', size: 170,
			cell: (c) => (
				<button className="rounded px-1 hover:bg-slate-100" title="Show timing columns">
					{formatDate(c.getValue() as string | null)}
				</button>
			)
		},
	];
}


// const dataMapping: ColumnDef<FacebookCampaign>[] = 