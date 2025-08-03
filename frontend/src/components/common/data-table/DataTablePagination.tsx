import React, { useState } from 'react'


interface DataTablePaginationProps {
	total?: number;
	page?: number;
	limit?: number;
}

function DataTablePaginationInner({ limit = 10, total, }: DataTablePaginationProps) {
	const [currentPage, setCurrentPage] = useState(1)


	const handlePrev = () => {
		setCurrentPage((prev) => Math.max(1, prev - 1))
	}

	const handleNext = () => {
		// setCurrentPage((prev) => Math.min(totalPages, prev + 1))
	}

	return (
		<div className={`space-y-4  `}>

			<div className="flex justify-between items-center text-sm px-1">
				<span>
					Trang {currentPage} / {total}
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
						// disabled={currentPage === totalPages}
						className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100"
					>
						Sau
					</button>
				</div>
			</div>
		</div>
	)
}

const DataTablePagination = React.memo(DataTablePaginationInner) as typeof DataTablePaginationInner

export default DataTablePagination
