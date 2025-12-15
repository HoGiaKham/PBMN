"use client"

import SearchInput from "@/components/common/form/SearchInput"
import { useCallback } from "react"

interface OrderFilterProps {
	customerSearch: string
	orderSearch: string
	shipmentSearch: string
	onCustomerSearchChange: (value: string) => void
	onOrderSearchChange: (value: string) => void
	onShipmentSearchChange: (value: string) => void
	onSearchSubmit: () => void
}

export default function OrderFilter({
	customerSearch,
	orderSearch,
	shipmentSearch,
	onCustomerSearchChange,
	onOrderSearchChange,
	onShipmentSearchChange,
	onSearchSubmit,
}: OrderFilterProps) {
	const handleCustomerSearchSubmit = useCallback(() => {
		onSearchSubmit()
	}, [onSearchSubmit])

	const handleOrderSearchSubmit = useCallback(() => {
		onSearchSubmit()
	}, [onSearchSubmit])

	const handleShipmentSearchSubmit = useCallback(() => {
		onSearchSubmit()
	}, [onSearchSubmit])

	return (
		<div className="grid grid-cols-3 gap-3">
			{/* Tìm kiếm theo khách hàng */}
			<div>
				<SearchInput
					className="w-full"
					placeholder="Tìm theo tên khách hàng hoặc số điện thoại"
					onChange={onCustomerSearchChange}
					onSubmit={handleCustomerSearchSubmit}
					debounceDelay={300}
				/>
			</div>

			{/* Tìm kiếm theo đơn hàng */}
			<div>
				<SearchInput
					className="w-full"
					placeholder="Tìm theo mã đơn hàng, mã đơn ngoài hoặc người tạo đơn"
					onChange={onOrderSearchChange}
					onSubmit={handleOrderSearchSubmit}
					debounceDelay={300}
				/>
			</div>

			{/* Tìm kiếm theo vận đơn */}
			<div>
				<SearchInput
					className="w-full"
					placeholder="Tìm theo mã vận đơn"
					onChange={onShipmentSearchChange}
					onSubmit={handleShipmentSearchSubmit}
					debounceDelay={300}
				/>
			</div>
		</div>
	)
}

