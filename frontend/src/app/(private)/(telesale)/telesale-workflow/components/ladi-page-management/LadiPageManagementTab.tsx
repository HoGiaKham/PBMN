"use client"

import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Button from "@/components/common/button/Button"
import { showToast } from "@/components/common/ToastMessage"
import { approveLadiPage, getAllLadiPagesAdmin } from "@/features/ladi-page"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { useEffect, useMemo, useState } from "react"
import { LuCheck, LuExternalLink, LuRefreshCw } from "react-icons/lu"

export default function LadiPageManagementTab() {
	const [search, setSearch] = useState("")
	const [selectedFlowIds, setSelectedFlowIds] = useState<Record<string, string>>({})
	const queryClient = useQueryClient()

	const { data: ladiPages, isLoading, isFetching, refetch } = useQuery({
		queryKey: ["ladi-pages-all"],
		queryFn: () => getAllLadiPagesAdmin({ page: 1, limit: 1000 }),
	})

	// Tính toán thống kê LadiPage
	const ladiPageStats = useMemo(() => {
		if (!ladiPages?.data) {
			return {
				approved: 0,
				pending: 0,
				waitingApproval: 0,
				active: 0,
				withFlow: 0,
			}
		}
		return {
			approved: ladiPages.data.filter((page) => page.approved).length,
			pending: ladiPages.data.filter((page) => !page.approved).length,
			waitingApproval: ladiPages.data.filter((page) => page.needApprove).length,
			active: ladiPages.data.filter((page) => page.isActive).length,
			withFlow: ladiPages.data.filter((page) => page.flowId).length,
		}
	}, [ladiPages?.data])

	// Initialize selectedFlowIds with current flowId from pages
	useEffect(() => {
		if (ladiPages?.data) {
			const initialFlowIds: Record<string, string> = {}
			ladiPages.data.forEach((page) => {
				if (page.flowId) {
					initialFlowIds[page.id] = page.flowId
				}
			})
			setSelectedFlowIds((prev) => {
				// Only update if not already set to avoid overwriting user selections
				const updated = { ...prev }
				Object.keys(initialFlowIds).forEach((pageId) => {
					if (!updated[pageId]) {
						updated[pageId] = initialFlowIds[pageId]
					}
				})
				return updated
			})
		}
	}, [ladiPages?.data])

	const { data: flows } = useTelesalesFlowAssignmentsQuery()

	// Approve mutation
	const approveMutation = useMutation({
		mutationFn: ({ id, flowId }: { id: string; flowId: string }) => approveLadiPage(id, flowId),
		onMutate: async ({ id, flowId }) => {
			// Cancel outgoing refetches
			await queryClient.cancelQueries({ queryKey: ["ladi-pages-all"] })

			// Snapshot previous value
			const previousData = queryClient.getQueryData(["ladi-pages-all"])

			// Optimistically update
			queryClient.setQueryData(["ladi-pages-all"], (old: any) => {
				if (!old?.data) return old
				return {
					...old,
					data: old.data.map((page: any) =>
						page.id === id
							? {
								...page,
								approved: true,
								needApprove: false,
								flowId: flowId,
								approveDate: new Date().toISOString(),
							}
							: page,
					),
				}
			})

			return { previousData }
		},
		onSuccess: (data, variables) => {
			// Update with server response
			queryClient.setQueryData(["ladi-pages-all"], (old: any) => {
				if (!old?.data) return old
				return {
					...old,
					data: old.data.map((page: any) =>
						page.id === variables.id ? data : page,
					),
				}
			})
			showToast({
				status: "success",
				title: "Thành công",
				content: "Đã phê duyệt Ladi Page",
			})
		},
		onError: (error: any, variables, context) => {
			// Rollback on error
			if (context?.previousData) {
				queryClient.setQueryData(["ladi-pages-all"], context.previousData)
			}
			showToast({
				status: "failed",
				title: "Lỗi",
				content: error.message || "Không thể phê duyệt Ladi Page",
			})
		},
	})

	const filteredPages = useMemo(() => {
		if (!ladiPages?.data) return []

		let result = ladiPages.data

		// Filter by search
		if (search.trim()) {
			const searchLower = search.toLowerCase()
			result = ladiPages.data.filter(
				(page) =>
					page.link?.toLowerCase().includes(searchLower) ||
					page.name?.toLowerCase().includes(searchLower) ||
					page.description?.toLowerCase().includes(searchLower),
			)
		}

		// Sort: needApprove lên đầu, sau đó theo createdAt DESC
		return [...result].sort((a, b) => {
			if (a.needApprove && !b.needApprove) return -1
			if (!a.needApprove && b.needApprove) return 1
			return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
		})
	}, [ladiPages, search])

	const handleFlowChange = (pageId: string, flowId: string) => {
		setSelectedFlowIds((prev) => ({
			...prev,
			[pageId]: flowId,
		}))
	}

	const handleApprove = (pageId: string) => {
		const flowId = selectedFlowIds[pageId]
		if (!flowId) {
			alert("Vui lòng chọn flow trước khi phê duyệt")
			return
		}
		// Gọi approve API cho cả trường hợp needApprove và approved (để update flowId)
		approveMutation.mutate({ id: pageId, flowId })
	}

	return (
		<div className="w-full">
			{/* LadiPage Statistics */}
			<div className="flex items-center justify-between gap-4 flex-wrap bg-white border-b border-line p-3">
				<div className="flex items-center gap-1.5">
					<span className="text-xs text-slate-500">Đã duyệt:</span>
					<span className="text-sm font-bold text-green-600">{ladiPageStats.approved}</span>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="text-xs text-slate-500">Chưa duyệt:</span>
					<span className="text-sm font-bold text-orange-600">{ladiPageStats.pending}</span>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="text-xs text-slate-500">Chờ duyệt:</span>
					<span className="text-sm font-bold text-blue-600">{ladiPageStats.waitingApproval}</span>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="text-xs text-slate-500">Đang hoạt động:</span>
					<span className="text-sm font-bold text-blue-600">{ladiPageStats.active}</span>
				</div>
				<div className="flex items-center gap-1.5">
					<span className="text-xs text-slate-500">Đã gán nguồn:</span>
					<span className="text-sm font-bold text-purple-600">{ladiPageStats.withFlow}</span>
				</div>
			</div>
			<div className="p-3 space-y-3">
				{/* Header */}
				<div className="space-y-3">
					<div className="flex items-start justify-between gap-4">
						<div>
							<h1 className="text-sm font-bold text-slate-800">Quản lý Ladi Page</h1>
							<p className="text-xs text-slate-500 mt-1">
								Xem danh sách tất cả Ladi Page và phê duyệt các trang cần duyệt
							</p>
						</div>

					</div>

					<div className="flex items-end justify-between gap-2">
						<div className="flex items-center gap-2">
							<SearchInput
								className="w-[500px]"
								placeholder="Tìm kiếm theo link, tên, mô tả..."
								onChange={setSearch}
								onSubmit={() => { }}
								debounceDelay={300}
							/>
							<button
								type="button"
								onClick={() => refetch()}
								disabled={isFetching}
								className="outline-none h-[36px] w-[36px] flex items-center justify-center rounded-sm border border-line bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
								title="Tải lại danh sách"
							>
								<LuRefreshCw
									size={16}
									className={isFetching ? "animate-spin text-gray-400" : "text-gray-600"}
								/>
							</button>
						</div>
					</div>
				</div>

				{/* Card Grid */}
				{isLoading ? (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
						{[...Array(8)].map((_, i) => (
							<div
								key={i}
								className="bg-white border border-line rounded-df p-2"
							>
								<div className="h-4 bg-slate-200 rounded mb-2" />
								<div className="h-3 bg-slate-200 rounded w-2/3 mb-3" />
								<div className="h-3 bg-slate-200 rounded w-1/2" />
							</div>
						))}
					</div>
				) : filteredPages.length === 0 ? (
					<div className="bg-white border border-line rounded-md p-8 text-center">
						<p className="text-sm text-slate-500">Không tìm thấy Ladi Page nào.</p>
					</div>
				) : (
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 gap-2">
						{filteredPages.map((page) => (
							<div
								key={page.id}
								className={clsx(
									"rounded-df p-2 transition-all bg-white border",
									page.needApprove
										? "border-l-[5px] border-l-red-600 border-t-red-600 border-r-red-600 border-b-red-600 hover:border-red-700 hover:shadow-md"
										: page.approved
											? "border-l-[5px] border-l-green-600 border-t-green-600 border-r-green-600 border-b-green-600 hover:border-green-700 hover:shadow-md"
											: "border-l-[5px] border-l-gray-400 border-t-gray-400 border-r-gray-400 border-b-gray-400 hover:border-gray-500 hover:shadow-md",
								)}
							>
								{/* Header: Name */}
								<div className="mb-2">
									<div className="font-semibold text-sm truncate text-slate-800">
										{page.name || "Ladi Page"}
									</div>
								</div>

								{/* Link */}
								<div className="mb-2">
									<a
										href={page.link}
										target="_blank"
										rel="noopener noreferrer"
										className="text-[0.775rem] text-blue-600 hover:underline truncate flex items-center gap-1"
									>
										<span className="truncate">{page.link}</span>
										<LuExternalLink size={12} />
									</a>
								</div>

								{/* Owner */}
								{page.user?.fullName && (
									<div className="mb-2">
										<div className="text-[0.775rem] font-semibold text-slate-600 truncate">
											Nhân viên: {page.user.fullName}
										</div>
									</div>
								)}

								{/* Status badges */}
								<div className="flex items-center gap-2 mb-2 flex-wrap">
									<span
										className={clsx(
											"text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
											page.isActive
												? "bg-green-50 text-green-700"
												: "bg-gray-100 text-slate-600",
										)}
									>
										{page.isActive ? "Hoạt động" : "Tạm dừng"}
									</span>
									<span
										className={clsx(
											"text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
											page.approved
												? "bg-blue-50 text-blue-700"
												: "bg-orange-50 text-orange-700",
										)}
									>
										{page.approved ? "Đã duyệt" : "Chờ duyệt"}
									</span>
									{page.needApprove && (
										<span className="text-[0.7rem] px-2 py-0.5 rounded-full font-medium bg-red-50 text-red-700">
											Cần duyệt
										</span>
									)}
								</div>

								{/* Actions */}
								<div className="pt-2 border-t border-line space-y-2">
									<DefaultSelectDropdown
										value={selectedFlowIds[page.id] || page.flowId || ""}
										options={[
											{ id: "", name: "-- Chọn Flow --" },
											...(flows || []),
										]}
										onChange={(flow) => handleFlowChange(page.id, flow?.id || "")}
										getLabel={(flow) => flow.name}
										getValue={(flow) => flow.id}
										placeholder="-- Chọn Flow --"
										className="w-full"
										buttonClassName="w-full text-[0.75rem] px-2 py-1.5"
										searchable
										searchPlaceholder="Tìm kiếm flow..."
										disabled={!page.needApprove && !page.approved}
									/>
									<Button
										variant="primary"
										size="sm"
										onClick={() => handleApprove(page.id)}
										disabled={
											(!page.needApprove && !page.approved) ||
											approveMutation.isPending ||
											!selectedFlowIds[page.id] ||
											(page.approved && selectedFlowIds[page.id] === page.flowId)
										}
										className="w-full flex items-center justify-center !text-[0.75rem]"
									>
										Phê duyệt
									</Button>
								</div>
							</div>
						))}
					</div>
				)}

			</div>
		</div>
	)
}

