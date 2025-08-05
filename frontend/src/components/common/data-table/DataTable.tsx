'use client'

import TableLoadingOverlay from '@/components/overlay/TableLoadingOverlay'
import clsx from 'clsx'
import React, { memo, useEffect, useState } from 'react'

export type DataColumn<T> = {
	key: string
	field?: keyof T
	label: string
	render?: (value: any, row: T, rowIndex: number) => React.ReactNode
	className?: string
}

interface DataTableProps<T> {
	data: T[]
	columns: DataColumn<T>[]
	loading: boolean
}

function DataTableInner<T>({ data, columns, loading }: DataTableProps<T>) {
	const [showLoading, setShowLoading] = useState(false)

	useEffect(() => {
		let timeout: NodeJS.Timeout
		if (loading) {
			setShowLoading(true)
		} else {
			timeout = setTimeout(() => {
				setShowLoading(false)
			}, 1000)
		}
		return () => clearTimeout(timeout)
	}, [loading])

	return (
		<div className="overflow-auto max-h-[500px] border border-line bg-white w-full max-w-full rounded-md relative custom-scrollbar">
			<TableLoadingOverlay show={showLoading} />
			<table className="table-custom min-w-full border-collapse table-striped">
				<thead>
					<tr className="text-left text-[0.95rem] text-primary font-semibold">
						{columns.map((col, index) => (
							<th
								key={String(col.key)}
								className={clsx(
									'pl-6 pr-4 py-3 sticky top-0 z-10 bg-primary-bg',
									col.className
								)}
							>
								{index !== 0 && (
									<span className="absolute left-0 top-[0] bottom-[0] bg-white w-[2px]" />
								)}
								{col.label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{data.length === 0 ? (
						<tr>
							<td colSpan={columns.length} className="font-medium text-center py-6 text-gray-500">
								Không có dữ liệu
							</td>
						</tr>
					) : (
						data.map((row, rowIndex) => (
							<tr key={`row-${rowIndex}`} className="border-t border-t-line hover:bg-gray-50 transition">
								{columns.map((col, colIndex) => (
									<td key={String(col.key)} className={`relative text-[0.95rem] font-medium pl-6 pr-4 py-2 ${col.className || ''}`}>
										{colIndex !== 0 &&
											<span className='absolute left-0 top-[0] bottom-[0] rounded-full bg-gray-200 w-[2px]'></span>
										}
										{col.render
											? col.render(col?.field && row[col.field], row, rowIndex)
											: (col?.field && (row[col.field] as React.ReactNode))}
									</td>
								))}
							</tr>
						))
					)}
				</tbody>
			</table>
		</div>
	);
}

const DataTable = memo(DataTableInner) as typeof DataTableInner

export default DataTable
