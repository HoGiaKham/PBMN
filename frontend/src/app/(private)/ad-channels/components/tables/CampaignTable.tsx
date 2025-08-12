// app/components/CampaignTableAdsManager.tsx
'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

/** ================== Types ================== */
type Delivery =
	| 'Bản nháp'
	| 'Đang chạy'
	| 'Tạm dừng'
	| 'Đang xem xét'
	| 'Bị từ chối'
	| 'Đã kết thúc'

type BidStrategy =
	| 'LOWEST_COST_WITHOUT_CAP'
	| 'LOWEST_COST_WITH_BID_CAP'
	| 'COST_CAP'

type Objective =
	| 'TRAFFIC'
	| 'CONVERSIONS'
	| 'LEAD_GENERATION'
	| 'VIDEO_VIEWS'
	| 'ENGAGEMENT'

type Campaign = {
	id: string
	name: string
	status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED' | 'DELETED'
	effective_status:
	| 'ACTIVE'
	| 'PAUSED'
	| 'ARCHIVED'
	| 'DELETED'
	| 'IN_PROCESS'
	| 'WITH_ISSUES'
	objective: Objective
	bid_strategy: BidStrategy
	daily_budget?: number | null     // VNĐ
	lifetime_budget?: number | null  // VNĐ
	start_time?: string | null       // ISO
	stop_time?: string | null        // ISO
	delivery: Delivery
	insights: {
		results: number        // số kết quả (ví dụ: lượt nhắn tin/chuyển đổi)
		reach: number          // tiếp cận
		impressions: number    // hiển thị
		amount_spent: number   // VNĐ
		cost_per_result?: number | null // VNĐ/kết quả
	}
}

/** ================== Helpers ================== */
const fCurrency = (n?: number | null) =>
	typeof n === 'number'
		? n.toLocaleString('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
		: '-'

const fNumber = (n?: number | null) =>
	typeof n === 'number' ? n.toLocaleString('vi-VN') : '-'

const fDate = (iso?: string | null) =>
	iso ? new Date(iso).toLocaleDateString('vi-VN') : '-'

const deliveryBadgeColor: Record<Delivery, string> = {
	'Bản nháp': 'bg-gray-200 text-gray-700',
	'Đang chạy': 'bg-green-100 text-green-700',
	'Tạm dừng': 'bg-yellow-100 text-yellow-700',
	'Đang xem xét': 'bg-blue-100 text-blue-700',
	'Bị từ chối': 'bg-red-100 text-red-700',
	'Đã kết thúc': 'bg-gray-100 text-gray-600',
}

/** ================== Mock dataset + API next-cursor ================== */
function rand(min: number, max: number) {
	return Math.floor(Math.random() * (max - min + 1)) + min
}

const MOCK_CAMPAIGNS: Campaign[] = Array.from({ length: 240 }).map((_, i) => {
	const started = new Date()
	started.setDate(started.getDate() - rand(1, 45))
	const willEnd = Math.random() > 0.65 ? new Date(started.getTime() + rand(3, 30) * 86400000) : null

	const daily = Math.random() > 0.5 ? rand(50_000, 800_000) : null
	const lifetime = daily ? null : rand(2_000_000, 30_000_000)

	const impressions = rand(5_000, 500_000)
	const reach = Math.max(1, Math.floor(impressions * (0.4 + Math.random() * 0.5)))
	const results = rand(10, 1200)
	const amount_spent = (daily ?? lifetime ?? 0) * (0.6 + Math.random() * 0.6)
	const cost_per_result = results > 0 ? Math.max(500, Math.round(amount_spent / results)) : null

	const deliveries: Delivery[] = ['Đang chạy', 'Tạm dừng', 'Đang xem xét', 'Bản nháp', 'Bị từ chối', 'Đã kết thúc']
	const delivery = deliveries[i % deliveries.length]

	const objectives: Objective[] = ['TRAFFIC', 'CONVERSIONS', 'LEAD_GENERATION', 'VIDEO_VIEWS', 'ENGAGEMENT']
	const strategies: BidStrategy[] = ['LOWEST_COST_WITHOUT_CAP', 'LOWEST_COST_WITH_BID_CAP', 'COST_CAP']

	return {
		id: `cmp_${(i + 1).toString().padStart(4, '0')}`,
		name: `Chiến dịch #${i + 1}`,
		status: (['ACTIVE', 'PAUSED', 'ARCHIVED', 'DELETED'] as Campaign['status'][])[i % 4],
		effective_status: (['ACTIVE', 'PAUSED', 'WITH_ISSUES', 'IN_PROCESS'] as Campaign['effective_status'][])[i % 4],
		objective: objectives[i % objectives.length],
		bid_strategy: strategies[i % strategies.length],
		daily_budget: daily,
		lifetime_budget: lifetime,
		start_time: started.toISOString(),
		stop_time: willEnd ? willEnd.toISOString() : null,
		delivery,
		insights: {
			results,
			reach,
			impressions,
			amount_spent: Math.round(amount_spent),
			cost_per_result,
		},
	}
})

// Cursor = chỉ số bắt đầu (string). Trả về { data, paging.cursors.after }
async function mockFetchCampaigns(limit = 50, after?: string) {
	const start = Number(after ?? '0')
	await new Promise(r => setTimeout(r, 350)) // giả lập latency
	const slice = MOCK_CAMPAIGNS.slice(start, start + limit)
	const next = start + slice.length < MOCK_CAMPAIGNS.length ? String(start + slice.length) : undefined

	const res: { data: Campaign[]; paging: { cursors: { after?: string } } } = {
		data: slice,
		paging: { cursors: { after: next } },
	}
	return res
}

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
	name: 300,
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
	name: 360,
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
export default function CampaignTableAdsManager() {
	/** Data + paging */
	const [rows, setRows] = useState<Campaign[]>([])
	const [after, setAfter] = useState<string | undefined>(undefined)
	const [isLoading, setIsLoading] = useState(false)
	const [hasMore, setHasMore] = useState(true)

	/** Column widths & resizing */
	const [widths, setWidths] = useState(DEFAULT_WIDTH)
	const resizingRef = useRef<{ col: ColumnId; startX: number; startW: number } | null>(null)

	/** First load */
	useEffect(() => {
		let mounted = true;
		(async () => {
			setIsLoading(true)
			const res = await mockFetchCampaigns(50)
			if (!mounted) return
			setRows(res.data)
			const next = res.paging.cursors.after
			setAfter(next)
			setHasMore(Boolean(next))
			setIsLoading(false)
		})()
		return () => { mounted = false }
	}, [])

	/** Load more via sentinel */
	const sentinelRef = useRef<HTMLDivElement | null>(null)
	useEffect(() => {
		if (!sentinelRef.current) return
		const io = new IntersectionObserver(
			(entries) => {
				const entry = entries[0]
				if (entry.isIntersecting && hasMore && !isLoading) {
					(async () => {
						setIsLoading(true)
						const res = await mockFetchCampaigns(50, after)
						setRows(prev => [...prev, ...res.data])
						const next = res.paging.cursors.after
						setAfter(next)
						setHasMore(Boolean(next))
						setIsLoading(false)
					})()
				}
			},
			{ threshold: 0.25 }
		)
		io.observe(sentinelRef.current)
		return () => io.disconnect()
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
				<table className="min-w-full border-collapse">
					<thead className="sticky top-0 z-10">
						<tr className="bg-gray-50">
							{columns.map(col => (
								<th
									key={col}
									style={{ width: widths[col], minWidth: MIN_WIDTH[col] }}
									className="relative border-b border-r border-line text-left text-sm font-medium px-3 py-2"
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
								{/* Toggle (mock) */}
								<td className="border-b border-r border-line px-3 py-2" style={{ width: widths.toggle, minWidth: MIN_WIDTH.toggle }}>
									<label className="inline-flex items-center cursor-pointer" role="switch">
										<input
											type="checkbox"
											defaultChecked={row.status === 'ACTIVE'}
											// style toggle trực tiếp trên input
											className="
												relative w-11 h-6 appearance-none rounded-full bg-gray-300 transition-colors
												checked:bg-green-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500
												after:content-[''] after:absolute after:top-[2px] after:left-[2px]
												after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow
												after:transition-transform checked:after:translate-x-5
											"
										/>
									</label>
								</td>

								{/* Name */}
								<td className="border-b border-r border-line px-3 py-2" style={{ width: widths.name, minWidth: MIN_WIDTH.name }}>
									<div className="font-medium text-blue-600 hover:underline cursor-pointer text-md">{row.name}</div>
									<div className="text-xs text-gray-500">ID: {row.id}</div>
								</td>

								{/* Delivery */}
								<td className="border-b border-r border-line px-3 py-2" style={{ width: widths.delivery, minWidth: MIN_WIDTH.delivery }}>
									<span className={`px-2 py-1 rounded text-xs ${deliveryBadgeColor[row.delivery]}`}>
										{row.delivery}
									</span>
								</td>

								{/* Bid Strategy */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.bid_strategy, minWidth: MIN_WIDTH.bid_strategy }}>
									{row.bid_strategy
										.replaceAll('_', ' ')
										.toLowerCase()
										.replace(/^\w/, (c) => c.toUpperCase())}
								</td>

								{/* Budget */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.budget, minWidth: MIN_WIDTH.budget }}>
									{row.daily_budget ? `Sử dụng ngân sách ngày - ${fCurrency(row.daily_budget)}`
										: row.lifetime_budget ? `Sử dụng ngân sách trọn đời - ${fCurrency(row.lifetime_budget)}`
											: '-'}
								</td>

								{/* Results */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.results, minWidth: MIN_WIDTH.results }}>
									{fNumber(row.insights.results)}
								</td>

								{/* Reach */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.reach, minWidth: MIN_WIDTH.reach }}>
									{fNumber(row.insights.reach)}
								</td>

								{/* Impressions */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.impressions, minWidth: MIN_WIDTH.impressions }}>
									{fNumber(row.insights.impressions)}
								</td>

								{/* Cost per result */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.cpr, minWidth: MIN_WIDTH.cpr }}>
									{row.insights.cost_per_result ? fCurrency(row.insights.cost_per_result) : '-'}
								</td>

								{/* Amount spent */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.spent, minWidth: MIN_WIDTH.spent }}>
									{fCurrency(row.insights.amount_spent)}
								</td>

								{/* Ends */}
								<td className="border-b border-r border-line px-3 py-2 text-sm" style={{ width: widths.ends, minWidth: MIN_WIDTH.ends }}>
									{row.stop_time ? fDate(row.stop_time) : 'Đang diễn ra'}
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
			</div>

			<div className="text-xs text-gray-500 mt-2">
				Kéo mép phải của tiêu đề để đổi độ rộng cột. Header dính giúp so sánh dễ hơn khi cuộn ngang/dọc.
			</div>
		</div>
	)
}
