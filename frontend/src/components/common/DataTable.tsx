import React, { useMemo, useState } from 'react'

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
	emptyMessage?: string
	rowKey?: (row: T, index: number) => string | number
	className?: string
	pageSize?: number
}

export default function DataTable<T>({
	data,
	columns,
	emptyMessage = 'Không có dữ liệu',
	rowKey,
	className = '',
	pageSize = 10,
}: DataTableProps<T>) {
	const [currentPage, setCurrentPage] = useState(1)

	const totalPages = Math.ceil(data.length / pageSize)

	const paginatedData = useMemo(() => {
		const start = (currentPage - 1) * pageSize
		const end = start + pageSize
		return data.slice(start, end)
	}, [data, currentPage, pageSize])

	const handlePrev = () => {
		setCurrentPage((prev) => Math.max(1, prev - 1))
	}

	const handleNext = () => {
		setCurrentPage((prev) => Math.min(totalPages, prev + 1))
	}

	return (
		<div className={`space-y-4 ${className}`}>
			{/* Table */}
			<div className="overflow-x-auto border border-line rounded">
				<table className="min-w-full bg-white">
					<thead>
						<tr className="bg-gray-100 text-left text-sm font-semibold text-gray-600">
							{columns.map((col) => (
								<th key={String(col.key)} className={`px-4 py-3 ${col.className || ''}`}>
									{col.label}
								</th>
							))}
						</tr>
					</thead>
					<tbody>
						{paginatedData.length === 0 ? (
							<tr>
								<td colSpan={columns.length} className="text-center py-6 text-gray-500">
									{emptyMessage}
								</td>
							</tr>
						) : (
							paginatedData.map((row, rowIndex) => (
								<tr
									key={rowKey ? rowKey(row, rowIndex) : rowIndex}
									className="border-t border-t-line hover:bg-gray-50 transition"
								>
									{columns.map((col) => (
										<td key={String(col.key)} className={`px-4 py-2 ${col.className || ''}`}>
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

			{/* Pagination */}
			{totalPages > 1 && (
				<div className="flex justify-between items-center text-sm px-1">
					<span>
						Trang {currentPage} / {totalPages}
					</span>
					<div className="space-x-2">
						<button
							onClick={handlePrev}
							disabled={currentPage === 1}
							className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
						>
							Trước
						</button>
						<button
							onClick={handleNext}
							disabled={currentPage === totalPages}
							className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
						>
							Sau
						</button>
					</div>
				</div>
			)}
		</div>
	)
}
