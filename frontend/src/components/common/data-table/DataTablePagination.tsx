import { ChevronLeft, ChevronRight } from 'lucide-react'
import React from 'react'

interface DataTablePaginationProps {
	total?: number
	page?: number
	limit?: number
	onPageChange: (page: number) => void
}

function DataTablePaginationInner({
	page = 1,
	limit = 20,
	total,
	onPageChange,
}: DataTablePaginationProps) {
	const totalPages = total ? Math.ceil(total / limit) : 0

	const handlePrev = () => {
		if (page > 1) onPageChange(page - 1)
	}

	const handleNext = () => {
		if (page < totalPages) onPageChange(page + 1)
	}

	return (
		<div className="flex items-center justify-center">
			<div className="flex items-center gap-2">
				<button
					type='button'
					tabIndex={-1}
					onClick={handlePrev}
					disabled={page === 1}
					className="px-4 py-1.5 rounded text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
				>
					<ChevronLeft />
				</button>
				<span className="text-gray-700 font-medium">
					{page} OF {totalPages || 1}
				</span>
				<button
					type='button'
					tabIndex={-1}
					onClick={handleNext}
					disabled={page === totalPages}
					className="px-4 py-1.5 rounded text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
				>
					<ChevronRight />
				</button>
			</div>
		</div>
	)
}

const DataTablePagination = React.memo(DataTablePaginationInner) as typeof DataTablePaginationInner

export default DataTablePagination
