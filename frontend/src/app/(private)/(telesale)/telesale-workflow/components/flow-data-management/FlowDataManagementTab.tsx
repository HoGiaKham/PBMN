"use client"

import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import {
  updateApproveStatusTelesalesFlowData,
  getAllTelesalesFlowDataAdmin,
  ApproveStatus,
  TelesalesFlowDataType,
} from "@/features/telesales-flow-data"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { useEffect, useMemo, useState } from "react"
import { LuRefreshCw } from "react-icons/lu"
import FlowDataItem from "./FlowDataItem"

type FilterType = "all" | TelesalesFlowDataType

export default function FlowDataManagementTab() {
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState<FilterType>("all")
  const [selectedFlowIds, setSelectedFlowIds] = useState<Record<string, string>>({})
  const queryClient = useQueryClient()

  const {
    data: flowData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["telesales-flow-data-all", filterType],
    queryFn: () =>
      getAllTelesalesFlowDataAdmin({
        type: filterType !== "all" ? filterType : undefined,
        page: 1,
        limit: 1000,
      }),
  })

  // Tính toán thống kê
  const stats = useMemo(() => {
    if (!flowData?.data) {
      return {
        approved: 0,
        pending: 0,
        waitingApproval: 0,
        rejected: 0,
        active: 0,
        withFlow: 0,
        hotline: 0,
        ladiPage: 0,
      }
    }
    return {
      approved: flowData.data.filter((item) => item.approveStatus === ApproveStatus.APPROVED)
        .length,
      pending: flowData.data.filter((item) => item.approveStatus === ApproveStatus.PENDING).length,
      waitingApproval: flowData.data.filter(
        (item) => item.approveStatus === ApproveStatus.WAITING_APPROVAL,
      ).length,
      rejected: flowData.data.filter((item) => item.approveStatus === ApproveStatus.REJECTED)
        .length,
      active: flowData.data.filter((item) => item.isActive).length,
      withFlow: flowData.data.filter((item) => item.flowId).length,
      hotline: flowData.data.filter((item) => item.type === TelesalesFlowDataType.HOTLINE).length,
      ladiPage: flowData.data.filter((item) => item.type === TelesalesFlowDataType.LADI_PAGE)
        .length,
    }
  }, [flowData?.data])

  // Initialize selectedFlowIds with current flowId from data
  useEffect(() => {
    if (flowData?.data) {
      const initialFlowIds: Record<string, string> = {}
      flowData.data.forEach((item) => {
        if (item.flowId) {
          initialFlowIds[item.id] = item.flowId
        }
      })
      setSelectedFlowIds((prev) => {
        const updated = { ...prev }
        Object.keys(initialFlowIds).forEach((itemId) => {
          if (!updated[itemId]) {
            updated[itemId] = initialFlowIds[itemId]
          }
        })
        return updated
      })
    }
  }, [flowData?.data])

  const { data: flows } = useTelesalesFlowAssignmentsQuery()

  // Approve mutation
  const approveMutation = useMutation({
    mutationFn: ({ id, flowId }: { id: string; flowId: string }) =>
      updateApproveStatusTelesalesFlowData(id, ApproveStatus.APPROVED, flowId),
    onMutate: async ({ id, flowId }) => {
      await queryClient.cancelQueries({ queryKey: ["telesales-flow-data-all", filterType] })
      const previousData = queryClient.getQueryData(["telesales-flow-data-all", filterType])
      queryClient.setQueryData(["telesales-flow-data-all", filterType], (old: any) => {
        if (!old?.data) return old
        return {
          ...old,
          data: old.data.map((item: any) =>
            item.id === id
              ? {
                  ...item,
                  approveStatus: ApproveStatus.APPROVED,
                  flowId: flowId,
                  approveDate: new Date().toISOString(),
                  isActive: true,
                }
              : item,
          ),
        }
      })
      return { previousData }
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(["telesales-flow-data-all", filterType], (old: any) => {
        if (!old?.data) return old
        return {
          ...old,
          data: old.data.map((item: any) => (item.id === variables.id ? data : item)),
        }
      })
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã phê duyệt nguồn dữ liệu",
      })
    },
    onError: (error: any, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["telesales-flow-data-all", filterType], context.previousData)
      }
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể phê duyệt nguồn dữ liệu",
      })
    },
  })

  // Reject mutation
  const rejectMutation = useMutation({
    mutationFn: (id: string) => updateApproveStatusTelesalesFlowData(id, ApproveStatus.REJECTED),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["telesales-flow-data-all", filterType] })
      const previousData = queryClient.getQueryData(["telesales-flow-data-all", filterType])
      queryClient.setQueryData(["telesales-flow-data-all", filterType], (old: any) => {
        if (!old?.data) return old
        return {
          ...old,
          data: old.data.map((item: any) =>
            item.id === id
              ? {
                  ...item,
                  approveStatus: ApproveStatus.REJECTED,
                }
              : item,
          ),
        }
      })
      return { previousData }
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(["telesales-flow-data-all", filterType], (old: any) => {
        if (!old?.data) return old
        return {
          ...old,
          data: old.data.map((item: any) => (item.id === variables ? data : item)),
        }
      })
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã từ chối phê duyệt nguồn dữ liệu",
      })
    },
    onError: (error: any, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(["telesales-flow-data-all", filterType], context.previousData)
      }
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể từ chối phê duyệt nguồn dữ liệu",
      })
    },
  })

  const filteredData = useMemo(() => {
    if (!flowData?.data) return []

    let result = flowData.data

    // Filter by search
    if (search.trim()) {
      const searchLower = search.toLowerCase()
      result = flowData.data.filter(
        (item) =>
          item.name?.toLowerCase().includes(searchLower) ||
          item.metadata?.link?.toLowerCase().includes(searchLower) ||
          JSON.stringify(item.metadata || {})
            .toLowerCase()
            .includes(searchLower),
      )
    }

    // Sort: WAITING_APPROVAL lên đầu, sau đó theo createdAt DESC
    return [...result].sort((a, b) => {
      if (
        a.approveStatus === ApproveStatus.WAITING_APPROVAL &&
        b.approveStatus !== ApproveStatus.WAITING_APPROVAL
      )
        return -1
      if (
        a.approveStatus !== ApproveStatus.WAITING_APPROVAL &&
        b.approveStatus === ApproveStatus.WAITING_APPROVAL
      )
        return 1
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    })
  }, [flowData, search])

  const handleFlowChange = (itemId: string, flowId: string) => {
    setSelectedFlowIds((prev) => ({
      ...prev,
      [itemId]: flowId,
    }))
  }

  const handleApprove = (itemId: string) => {
    const flowId = selectedFlowIds[itemId]
    if (!flowId) {
      alert("Vui lòng chọn flow trước khi phê duyệt")
      return
    }
    approveMutation.mutate({ id: itemId, flowId })
  }

  const handleReject = (itemId: string) => {
    if (!confirm("Bạn có chắc chắn muốn từ chối phê duyệt nguồn dữ liệu này?")) {
      return
    }
    rejectMutation.mutate(itemId)
  }

  return (
    <div className="w-full">
      {/* Statistics */}
      <div className="flex items-center justify-between gap-4 flex-wrap bg-white border-b border-line p-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Đã duyệt:</span>
          <span className="text-sm font-bold text-green-600">{stats.approved}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Chưa duyệt:</span>
          <span className="text-sm font-bold text-orange-600">{stats.pending}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Chờ duyệt:</span>
          <span className="text-sm font-bold text-blue-600">{stats.waitingApproval}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Đã từ chối:</span>
          <span className="text-sm font-bold text-red-600">{stats.rejected}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Đang hoạt động:</span>
          <span className="text-sm font-bold text-blue-600">{stats.active}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Đã gán nguồn:</span>
          <span className="text-sm font-bold text-purple-600">{stats.withFlow}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Hotline:</span>
          <span className="text-sm font-bold text-blue-700">{stats.hotline}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-500">Ladi Page:</span>
          <span className="text-sm font-bold text-purple-700">{stats.ladiPage}</span>
        </div>
      </div>
      <div className="p-3 space-y-3">
        {/* Header */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-sm font-bold text-slate-800">Quản lý nguồn dữ liệu</h1>
              <p className="text-xs text-slate-500 mt-1">
                Xem danh sách tất cả nguồn dữ liệu và phê duyệt các nguồn cần duyệt
              </p>
            </div>
          </div>

          <div className="flex items-end justify-between gap-2">
            <div className="flex items-center gap-2">
              {/* Filter by type */}
              <div className="flex items-center gap-1 border border-line rounded-df bg-white">
                <button
                  type="button"
                  onClick={() => setFilterType("all")}
                  className={clsx(
                    "px-3 py-1.5 text-xs font-medium transition-colors rounded-l-df",
                    filterType === "all"
                      ? "bg-primary text-white"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType(TelesalesFlowDataType.HOTLINE)}
                  className={clsx(
                    "px-3 py-1.5 text-xs font-medium transition-colors",
                    filterType === TelesalesFlowDataType.HOTLINE
                      ? "bg-primary text-white"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  Hotline
                </button>
                <button
                  type="button"
                  onClick={() => setFilterType(TelesalesFlowDataType.LADI_PAGE)}
                  className={clsx(
                    "px-3 py-1.5 text-xs font-medium transition-colors rounded-r-df",
                    filterType === TelesalesFlowDataType.LADI_PAGE
                      ? "bg-primary text-white"
                      : "text-slate-600 hover:bg-slate-50",
                  )}
                >
                  Ladi Page
                </button>
              </div>
              <SearchInput
                className="w-[500px]"
                placeholder="Tìm kiếm theo tên, link, metadata..."
                onChange={setSearch}
                onSubmit={() => {}}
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
              <div key={i} className="bg-white border border-line rounded-df p-2">
                <div className="h-4 bg-slate-200 rounded mb-2" />
                <div className="h-3 bg-slate-200 rounded w-2/3 mb-3" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : filteredData.length === 0 ? (
          <div className="bg-white border border-line rounded-md p-8 text-center">
            <p className="text-sm text-slate-500">Không tìm thấy nguồn dữ liệu nào.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 gap-2">
            {filteredData.map((item) => (
              <FlowDataItem
                key={item.id}
                item={item}
                selectedFlowId={selectedFlowIds[item.id] || ""}
                flows={flows}
                onFlowChange={handleFlowChange}
                onApprove={handleApprove}
                onReject={handleReject}
                isApproving={approveMutation.isPending}
                isRejecting={rejectMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
