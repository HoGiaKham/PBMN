'use client'

import { FacebookResponse } from '@/features/facebook/types'
import { FacebookCampaign } from '@/features/marketing/facebook-campaign/types'
import { formatCurrency, formatDate } from '@/lib'
import clsx from 'clsx'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** ================== Resizable Table Config ================== */
type ColumnId =
	| 'toggle'
	| 'name'
	| 'delivery'
	| 'bid_strategy'
	| 'budget'
	| 'results'
	| 'reach'
	| 'impressions'
	| 'cpr'
	| 'spent'
	| 'ends'

const COLUMN_HEADERS: Record<ColumnId, string> = {
	toggle: 'Tắt/Bật',
	name: 'Chiến dịch',
	delivery: 'Phân phối',
	bid_strategy: 'Chiến lược giá thầu',
	budget: 'Ngân sách',
	results: 'Kết quả',
	reach: 'Người tiếp cận',
	impressions: 'Lượt hiển thị',
	cpr: 'Chi phí trên mỗi kết quả',
	spent: 'Số tiền đã chi tiêu',
	ends: 'Kết thúc',
}

const MIN_WIDTH: Record<ColumnId, number> = {
	toggle: 80,
	name: 450,
	delivery: 140,
	bid_strategy: 200,
	budget: 250,
	results: 140,
	reach: 160,
	impressions: 160,
	cpr: 200,
	spent: 200,
	ends: 140,
}

const DEFAULT_WIDTH: Record<ColumnId, number> = {
	toggle: 90,
	name: 600,
	delivery: 160,
	bid_strategy: 220,
	budget: 250,
	results: 160,
	reach: 180,
	impressions: 180,
	cpr: 220,
	spent: 220,
	ends: 160,
}

/** ================== Component ================== */
export default function CampaignTableAdsManager({ data }: { data?: FacebookResponse<FacebookCampaign> }) {
	/** Data + paging */
	const [rows, setRows] = useState<FacebookCampaign[]>([])
	const [after, setAfter] = useState<string | undefined>(undefined)
	const [isLoading, setIsLoading] = useState(false)
	const [hasMore, setHasMore] = useState(true)

	/** Column widths & resizing */
	const [widths, setWidths] = useState(DEFAULT_WIDTH)
	const resizingRef = useRef<{ col: ColumnId; startX: number; startW: number } | null>(null)

	/** First load */
	useEffect(() => {
		if (!data?.data) return
		let mounted = true;
		(async () => {
			setIsLoading(true)

			if (!mounted) return
			setRows(data.data)
			const next = data.paging?.cursors?.after
			setAfter(next)
			setHasMore(Boolean(next))
			setIsLoading(false)
		})()
		return () => { mounted = false }
	}, [data])

	/** Load more via sentinel */
	const sentinelRef = useRef<HTMLDivElement | null>(null)
	useEffect(() => {
		if (!sentinelRef.current) return
		// const io = new IntersectionObserver(
		// 	(entries) => {
		// 		const entry = entries[0]
		// 		if (entry.isIntersecting && hasMore && !isLoading) {
		// 			(async () => {
		// 				setIsLoading(true)
		// 				const res = await mockFetchCampaigns(50, after)
		// 				setRows(prev => [...prev, ...res.data])
		// 				const next = res.paging.cursors.after
		// 				setAfter(next)
		// 				setHasMore(Boolean(next))
		// 				setIsLoading(false)
		// 			})()
		// 		}
		// 	},
		// 	{ threshold: 0.25 }
		// )
		// io.observe(sentinelRef.current)
		// return () => io.disconnect()
	}, [after, hasMore, isLoading])

	/** Resizing handlers */
	const onMouseDownResizer = (col: ColumnId, e: React.MouseEvent<HTMLDivElement>) => {
		resizingRef.current = { col, startX: e.clientX, startW: widths[col] }
		window.addEventListener('mousemove', onMouseMove)
		window.addEventListener('mouseup', onMouseUp, { once: true })
	}
	const onMouseMove = useCallback((e: MouseEvent) => {
		const s = resizingRef.current
		if (!s) return
		const delta = e.clientX - s.startX
		const nextW = Math.max(MIN_WIDTH[s.col], s.startW + delta)
		setWidths(prev => ({ ...prev, [s.col]: nextW }))
	}, [])

	const onMouseUp = useCallback(() => {
		resizingRef.current = null
		window.removeEventListener('mousemove', onMouseMove)
	}, [onMouseMove])
	useEffect(() => () => window.removeEventListener('mousemove', onMouseMove), [onMouseMove])

	const columns = useMemo<ColumnId[]>(
		() => ['toggle', 'name', 'delivery', 'bid_strategy', 'budget', 'results', 'reach', 'impressions', 'cpr', 'spent', 'ends'],
		[]
	)

	return (
		<div className="relative">
			<div className="overflow-auto max-h-[650px] rounded border border-line">
				<table className="min-w-full border-separate">
					<thead className="sticky top-0 z-10">
						<tr className="bg-gray-50">
							{columns.map(col => (
								<th
									key={col}
									style={{ width: widths[col], minWidth: MIN_WIDTH[col] }}
									className="relative border-b border-r border-line text-left text-[0.9rem] font-medium px-3 py-2"
								>
									<div className="pr-4 select-none">{COLUMN_HEADERS[col]}</div>
									{/* resizer */}
									<div
										onMouseDown={(e) => onMouseDownResizer(col, e)}
										className="absolute top-0 right-0 h-full w-1 cursor-col-resize"
										style={{ userSelect: 'none' }}
										title="Kéo để đổi độ rộng"
									/>
								</th>
							))}
						</tr>
					</thead>

					<tbody>
						{rows.map((row, i) => (
							<tr key={i} className="odd:bg-white even:bg-gray-50 hover:bg-green-50/40">
								<td className='border-b border-r border-line px-3 py-2 text-center'>
									<label className="relative inline-flex items-center justify-center cursor-pointer">
										<input
											type="checkbox"
											defaultChecked={row.status === 'ACTIVE'}
											className="sr-only peer"
										/>
										<div
											className={clsx(
												"w-9 h-5 bg-gray-300 rounded-full peer",
												"peer-checked:bg-primary transition-colors duration-300",
												"peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary/50"
											)}
										></div>
										<div
											className="absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full 
																							 transition-all duration-300 peer-checked:translate-x-4 shadow"
										></div>
									</label>
								</td>

								{/* Name */}
								<td className="border-b border-r border-line px-3 py-2" style={{ width: widths.name, minWidth: MIN_WIDTH.name }}>
									<div className="font-semibold text-primary tracking-tight hover:underline cursor-pointer text-[0.925rem]">{row.name}</div>
									<div className="mt-2 text-xs text-gray-500">ID: {row.id}</div>
								</td>

								{/* Delivery */}
								<td className="border-b border-r border-line px-3 py-2" style={{ width: widths.delivery, minWidth: MIN_WIDTH.delivery }}>
									{/* <span className={`px-2 py-1 rounded text-xs ${deliveryBadgeColor[row.delivery]}`}>
										{row.delivery}
									</span> */}
								</td>

								{/* Bid Strategy */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.bid_strategy, minWidth: MIN_WIDTH.bid_strategy }}>
									{row.bid_strategy?.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
								</td>

								{/* Budget */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.budget, minWidth: MIN_WIDTH.budget }}>
									{row.daily_budget ? `Sử dụng ngân sách ngày - ${formatCurrency(row.daily_budget)}`
										: row.lifetime_budget ? `Sử dụng ngân sách trọn đời - ${formatCurrency(row.lifetime_budget)}`
											: '-'}
								</td>

								{/* Results */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.results, minWidth: MIN_WIDTH.results }}>
									{/* {formatNumber(row.insights.results)} */}
								</td>

								{/* Reach */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.reach, minWidth: MIN_WIDTH.reach }}>
									{/* {fNumber(row.insights.reach)} */}
								</td>

								{/* Impressions */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.impressions, minWidth: MIN_WIDTH.impressions }}>
									{/* {fNumber(row.insights.impressions)} */}
								</td>

								{/* Cost per result */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.cpr, minWidth: MIN_WIDTH.cpr }}>
									{/* {row.insights.cost_per_result ? fCurrency(row.insights.cost_per_result) : '-'} */}
								</td>

								{/* Amount spent */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.spent, minWidth: MIN_WIDTH.spent }}>
									{/* {fCurrency(row.insights.amount_spent)} */}
								</td>

								{/* Ends */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.ends, minWidth: MIN_WIDTH.ends }}>
									{row.stop_time ? formatDate(row.stop_time) : 'Đang diễn ra'}
								</td>
							</tr>
						))}

						{/* Sentinel row */}
						<tr>
							<td colSpan={columns.length} className="px-3 py-3">
								<div ref={sentinelRef} />
								{isLoading && <div className="text-sm text-gray-500">Đang tải thêm…</div>}
								{!hasMore && <div className="text-sm text-gray-400">Hết dữ liệu</div>}
							</td>
						</tr>
					</tbody>
				</table>
			</div >

			<div className="text-xs text-gray-500 mt-2">
				Kéo mép phải của tiêu đề để đổi độ rộng cột. Header dính giúp so sánh dễ hơn khi cuộn ngang/dọc.
			</div>
		</div >
	)
}
