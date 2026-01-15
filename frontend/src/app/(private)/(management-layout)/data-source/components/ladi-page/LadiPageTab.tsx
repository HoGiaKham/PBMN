"use client"

import SearchInput from "@/components/common/form/SearchInput"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { useTelesalesFlowDataQuery } from "@/hooks/queries/useTelesalesFlowDataQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { useMemo, useState } from "react"
import DataSourceItem from "../telesales-flow-data/DataSourceItem"
import DataSourceCreateModal from "../telesales-flow-data/DataSourceCreateModal"
import { LuPlus, LuRefreshCw } from "react-icons/lu"
import { showToast } from "@/components/common/ToastMessage"
import {
  createTelesalesFlowData,
  deleteTelesalesFlowData,
  updateTelesalesFlowData,
  updateApproveStatusTelesalesFlowData,
} from "@/features/telesales-flow-data"
import { TelesalesFlowDataType, ApproveStatus } from "@/features/telesales-flow-data"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type {
  CreateTelesalesFlowDataDto,
  UpdateTelesalesFlowDataDto,
  TelesalesFlowData,
} from "@/features/telesales-flow-data"
import type { PaginatedResult } from "@/lib/shared/types"

export default function LadiPageTab() {
  const [searchQuery, setSearchQuery] = useState("")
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

  const { data, isFetching, refetch } = useTelesalesFlowDataQuery({
    search: searchQuery || undefined,
    type: TelesalesFlowDataType.LADI_PAGE,
    page: 1,
    limit: 100,
  })
  const visibleLoading = useDelayedLoading(isFetching, 1200)

  // Filter data theo search query
  const filteredData = useMemo(() => {
    if (!data?.data) return []
    if (!searchQuery.trim()) return data.data

    const query = searchQuery.toLowerCase()
    return data.data.filter((item) => {
      return (
        item.name?.toLowerCase().includes(query) ||
        item.metadata?.link?.toLowerCase().includes(query) ||
        JSON.stringify(item.metadata || {})
          .toLowerCase()
          .includes(query)
      )
    })
  }, [data, searchQuery])

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (dto: CreateTelesalesFlowDataDto) =>
      createTelesalesFlowData({ ...dto, type: TelesalesFlowDataType.LADI_PAGE }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["telesales-flow-data"] })
      setIsCreateModalOpen(false)
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã tạo Ladi Page mới",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể tạo Ladi Page",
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
        content: "Đã cập nhật Ladi Page",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể cập nhật Ladi Page",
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
        content: "Đã xóa Ladi Page",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể xóa Ladi Page",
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
    if (confirm("Bạn có chắc chắn muốn xóa Ladi Page này?")) {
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
    if (confirm("Bạn có chắc chắn muốn gửi yêu cầu duyệt Ladi Page này?")) {
      updateApproveStatusMutation.mutate({ id, approveStatus: ApproveStatus.WAITING_APPROVAL })
    }
  }

  const handleRefresh = () => {
    refetch()
  }

  return (
    <div className="p-3 space-y-3">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-800">Quản lý Ladi Page</h1>
          <p className="text-xs text-slate-500 mt-1">Quản lý các trang Ladi Page của bạn</p>
        </div>
        <div className="flex items-center gap-2">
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

      {/* Grid pages */}
      <div className="bg-white rounded-md border border-line p-3 relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="mb-3">
          <SearchInput
            placeholder="Tìm kiếm Ladi Page..."
            onChange={(value) => setSearchQuery(value)}
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {filteredData?.map((item) => (
            <DataSourceItem
              key={item.id}
              data={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onRequestApproval={handleRequestApproval}
            />
          ))}
        </div>
        {filteredData.length === 0 && !visibleLoading && (
          <div className="text-center py-12 text-gray-500">
            Chưa có Ladi Page nào. Hãy thêm Ladi Page mới để bắt đầu.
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
          initialData={{
            type: TelesalesFlowDataType.LADI_PAGE,
            isActive: true,
            approveStatus: ApproveStatus.PENDING,
          }}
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
