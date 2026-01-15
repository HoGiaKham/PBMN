"use client"

import SearchInput from "@/components/common/form/SearchInput"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { useTelesalesFlowDataQuery } from "@/hooks/queries/useTelesalesFlowDataQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { useMemo, useState } from "react"
import DataSourceItem from "./DataSourceItem"
import DataSourceCreateModal from "./DataSourceCreateModal"
import { LuPlus, LuRefreshCw } from "react-icons/lu"
import { showToast } from "@/components/common/ToastMessage"
import {
  createTelesalesFlowData,
  deleteTelesalesFlowData,
  updateTelesalesFlowData,
  updateApproveStatusTelesalesFlowData,
  ApproveStatus,
} from "@/features/telesales-flow-data"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type {
  CreateTelesalesFlowDataDto,
  UpdateTelesalesFlowDataDto,
  TelesalesFlowData,
} from "@/features/telesales-flow-data"
import { TelesalesFlowDataType } from "@/features/telesales-flow-data"
import type { PaginatedResult } from "@/lib/shared/types"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"

export default function TelesalesFlowDataTab() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedFlowId, setSelectedFlowId] = useState<string | undefined>(undefined)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingData, setEditingData] = useState<{
    id: string
    flowId?: string
    name?: string
    metadata?: Record<string, any>
    isActive: boolean
    approveStatus: string
    approveDate?: string | null
    type?: string
  } | null>(null)
  const queryClient = useQueryClient()

  const { data: flows } = useTelesalesFlowAssignmentsQuery()

  const { data, isFetching, refetch } = useTelesalesFlowDataQuery({
    search: searchQuery || undefined,
    flowId: selectedFlowId,
    page: 1,
    limit: 100,
  })
  const visibleLoading = useDelayedLoading(isFetching, 1200)

  // Filter data theo search query
  const filteredData = useMemo(() => {
    if (!data?.data) return []
    if (!searchQuery.trim() && !selectedFlowId) return data.data

    const query = searchQuery.toLowerCase()
    return data.data.filter((item) => {
      const matchesSearch =
        !searchQuery.trim() ||
        item.name?.toLowerCase().includes(query) ||
        JSON.stringify(item.metadata || {})
          .toLowerCase()
          .includes(query)
      const matchesFlow = !selectedFlowId || item.flowId === selectedFlowId
      return matchesSearch && matchesFlow
    })
  }, [data, searchQuery, selectedFlowId])

  // Group data theo type
  const groupedData = useMemo(() => {
    const groups: Record<string, TelesalesFlowData[]> = {}

    filteredData.forEach((item) => {
      const type = item.type || "unknown"
      if (!groups[type]) {
        groups[type] = []
      }
      groups[type].push(item)
    })

    return groups
  }, [filteredData])

  // Map type enum to display label
  const getTypeLabel = (type: string) => {
    switch (type) {
      case TelesalesFlowDataType.HOTLINE:
        return "Hotline"
      case TelesalesFlowDataType.LADI_PAGE:
        return "Ladi Page"
      default:
        return type || "Khác"
    }
  }

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (dto: CreateTelesalesFlowDataDto) => createTelesalesFlowData(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["telesales-flow-data"] })
      setIsCreateModalOpen(false)
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã tạo nguồn dữ liệu mới",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể tạo nguồn dữ liệu",
      })
    },
  })

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTelesalesFlowDataDto }) =>
      updateTelesalesFlowData(id, dto),
    onSuccess: (updatedData, variables) => {
      // Cập nhật cache trực tiếp thay vì gọi lại API
      queryClient.setQueriesData<PaginatedResult<TelesalesFlowData>>(
        { queryKey: ["telesales-flow-data"] },
        (oldData) => {
          if (!oldData) return oldData
          return {
            ...oldData,
            data: oldData.data.map((item) =>
              item.id === variables.id ? { ...item, ...variables.dto } : item,
            ),
          }
        },
      )
      setEditingData(null)
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã cập nhật nguồn dữ liệu",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật nguồn dữ liệu",
      })
    },
  })

  // Update flow mutation (chỉ cập nhật flowId)
  const updateFlowMutation = useMutation({
    mutationFn: ({ id, flowId }: { id: string; flowId: string | undefined }) =>
      updateTelesalesFlowData(id, { flowId }),
    onSuccess: (updatedData, variables) => {
      // Cập nhật cache trực tiếp thay vì gọi lại API
      queryClient.setQueriesData<PaginatedResult<TelesalesFlowData>>(
        { queryKey: ["telesales-flow-data"] },
        (oldData) => {
          if (!oldData) return oldData
          return {
            ...oldData,
            data: oldData.data.map((item) =>
              item.id === variables.id ? { ...item, flowId: variables.flowId } : item,
            ),
          }
        },
      )
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật flow",
      })
    },
  })

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTelesalesFlowData(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["telesales-flow-data"] })
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã xóa nguồn dữ liệu",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể xóa nguồn dữ liệu",
      })
    },
  })

  // Update approve status mutation
  const updateApproveStatusMutation = useMutation({
    mutationFn: ({
      id,
      approveStatus,
      flowId,
    }: {
      id: string
      approveStatus: ApproveStatus
      flowId?: string
    }) => updateApproveStatusTelesalesFlowData(id, approveStatus, flowId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["telesales-flow-data"] })
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã cập nhật trạng thái phê duyệt",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật trạng thái phê duyệt",
      })
    },
  })

  const handleCreate = (dto: CreateTelesalesFlowDataDto) => {
    createMutation.mutate(dto)
  }

  const handleUpdate = (id: string, dto: UpdateTelesalesFlowDataDto) => {
    updateMutation.mutate({ id, dto })
  }

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa nguồn dữ liệu này?")) {
      deleteMutation.mutate(id)
    }
  }

  const handleEdit = (data: TelesalesFlowData) => {
    setEditingData({
      id: data.id,
      ...(data.flowId && { flowId: data.flowId }),
      name: data.name,
      metadata: data.metadata,
      isActive: data.isActive,
      approveStatus: data.approveStatus,
      approveDate: data.approveDate,
      type: data.type,
    })
  }

  const handleRequestApproval = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn gửi yêu cầu duyệt nguồn dữ liệu này?")) {
      updateApproveStatusMutation.mutate({ id, approveStatus: ApproveStatus.WAITING_APPROVAL })
    }
  }

  const handleUpdateFlow = (id: string, flowId: string | undefined) => {
    updateFlowMutation.mutate({ id, flowId })
  }

  const handleRefresh = () => {
    refetch()
  }

  const flowOptions = useMemo(() => {
    if (!flows) return []
    return [{ id: "", name: "-- Tất cả Flow --" }, ...flows]
  }, [flows])

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-800">Quản lý nguồn dữ liệu</h1>
          <p className="text-xs text-slate-500 mt-1">Quản lý các nguồn dữ liệu telesales của bạn</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="min-w-[200px]">
            <DefaultSelectDropdown
              value={selectedFlowId || ""}
              options={flowOptions}
              onChange={(flow) => setSelectedFlowId(flow?.id || undefined)}
              getLabel={(flow) => flow.name}
              getValue={(flow) => flow.id}
              placeholder="Lọc theo Flow..."
              className="w-full"
              buttonClassName="w-full h-8 px-2 text-xs border border-gray-300 rounded flex items-center justify-between bg-white"
              searchable
              closeAfterSelect
              usePortal
              labelTextClassName="!text-[0.75rem]"
            />
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={handleRefresh}
            disabled={isFetching}
            className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <LuRefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-white bg-primary hover:bg-primary/90 active:bg-primary/95 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <LuPlus size={13} />
            <span>Thêm mới</span>
          </button>
        </div>
      </div>

      {/* Grid data */}
      <div className="bg-white rounded-md border border-line p-3 relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="mb-3">
          <SearchInput
            placeholder="Tìm kiếm nguồn dữ liệu..."
            onChange={(value) => setSearchQuery(value)}
          />
        </div>
        {Object.keys(groupedData).length > 0
          ? Object.entries(groupedData).map(([type, items]) => (
              <div key={type} className="mb-6 last:mb-0">
                <h3 className="text-sm font-semibold text-slate-700 mb-3 px-1">
                  {getTypeLabel(type)} ({items.length})
                </h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
                  {items.map((item) => (
                    <DataSourceItem
                      key={item.id}
                      data={item}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onRequestApproval={handleRequestApproval}
                      onUpdateFlow={handleUpdateFlow}
                    />
                  ))}
                </div>
              </div>
            ))
          : !visibleLoading && (
              <div className="text-center py-12 text-gray-500">
                Chưa có nguồn dữ liệu nào. Hãy thêm nguồn dữ liệu mới để bắt đầu.
              </div>
            )}
      </div>

      {/* Create Modal */}
      {isCreateModalOpen && (
        <DataSourceCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreate}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Modal */}
      {editingData && (
        <DataSourceCreateModal
          isOpen={!!editingData}
          onClose={() => setEditingData(null)}
          onSubmit={(dto) => handleUpdate(editingData.id, dto)}
          isLoading={updateMutation.isPending}
          initialData={editingData}
          isEdit
        />
      )}
    </div>
  )
}
