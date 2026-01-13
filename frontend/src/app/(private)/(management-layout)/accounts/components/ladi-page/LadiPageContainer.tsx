"use client"

import SearchInput from "@/components/common/form/SearchInput"
import TableLoadingOverlay from "@/components/common/overlay/TableLoadingOverlay"
import { useLadiPagesQuery } from "@/hooks/queries/useLadiPagesQuery"
import { useDelayedLoading } from "@/hooks/useDelayedLoading"
import { useMemo, useState } from "react"
import LadiPageItem from "./LadiPageItem"
import LadiPageCreateModal from "./LadiPageCreateModal"
import { LuPlus } from "react-icons/lu"
import { showToast } from "@/components/common/ToastMessage"
import {
  createLadiPage,
  deleteLadiPage,
  updateLadiPage,
  requestApprovalLadiPage,
} from "@/features/ladi-page"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import type { CreateLadiPageDto, UpdateLadiPageDto, LadiPage } from "@/features/ladi-page"
import { LADI_PAGES_KEY } from "@/lib/constants/query-key"

export default function LadiPageContainer() {
  const [searchQuery, setSearchQuery] = useState("")
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [editingPage, setEditingPage] = useState<{
    id: string
    link: string
    flowId?: string
    name?: string
    description?: string
    isActive: boolean
    approved: boolean
    needApprove: boolean
    approveDate?: string | null
  } | null>(null)
  const queryClient = useQueryClient()

  const { data, isFetching } = useLadiPagesQuery({
    search: searchQuery || undefined,
    page: 1,
    limit: 100,
  })
  const visibleLoading = useDelayedLoading(isFetching, 1200)

  // Filter data theo search query
  const filteredData = useMemo(() => {
    if (!data?.data) return []
    if (!searchQuery.trim()) return data.data

    const query = searchQuery.toLowerCase()
    return data.data.filter((page) => {
      return (
        page.link?.toLowerCase().includes(query) ||
        page.name?.toLowerCase().includes(query) ||
        page.description?.toLowerCase().includes(query)
      )
    })
  }, [data, searchQuery])

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (dto: CreateLadiPageDto) => createLadiPage(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LADI_PAGES_KEY] })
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
    mutationFn: ({ id, dto }: { id: string; dto: UpdateLadiPageDto }) => updateLadiPage(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LADI_PAGES_KEY] })
      setEditingPage(null)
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
    mutationFn: (id: string) => deleteLadiPage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LADI_PAGES_KEY] })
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

  // Request approval mutation
  const requestApprovalMutation = useMutation({
    mutationFn: (id: string) => requestApprovalLadiPage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [LADI_PAGES_KEY] })
      showToast({
        status: "success",
        title: "Thành công",
        content: "Đã gửi yêu cầu duyệt Ladi Page",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Lỗi",
        content: error.message || "Không thể gửi yêu cầu duyệt",
      })
    },
  })

  const handleCreate = (dto: CreateLadiPageDto) => {
    createMutation.mutate(dto)
  }

  const handleUpdate = (id: string, dto: UpdateLadiPageDto) => {
    updateMutation.mutate({ id, dto })
  }

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa Ladi Page này?")) {
      deleteMutation.mutate(id)
    }
  }

  const handleEdit = (page: LadiPage) => {
    setEditingPage({
      id: page.id,
      link: page.link,
      ...(page.flowId && { flowId: page.flowId }),
      name: page.name,
      description: page.description,
      isActive: page.isActive,
      approved: page.approved,
      needApprove: page.needApprove,
      approveDate: page.approveDate,
    })
  }

  const handleRequestApproval = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn gửi yêu cầu duyệt Ladi Page này?")) {
      requestApprovalMutation.mutate(id)
    }
  }

  return (
    <div className="w-full">
      {/* Header actions */}
      <div className="mb-4">
        <div className="h-full w-full flex items-center justify-between gap-6">
          <div className="flex-1 max-w-md">
            <SearchInput
              placeholder="Tìm kiếm Ladi Page..."
              onChange={(value) => setSearchQuery(value)}
            />
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90 transition"
          >
            <LuPlus size={18} />
            Thêm Ladi Page
          </button>
        </div>
      </div>

      {/* Grid pages */}
      <div className="relative">
        <TableLoadingOverlay show={visibleLoading} />
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
          {filteredData?.map((item) => (
            <LadiPageItem
              key={item.id}
              page={item}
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
        <LadiPageCreateModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={handleCreate}
          isLoading={createMutation.isPending}
        />
      )}

      {/* Edit Modal */}
      {editingPage && (
        <LadiPageCreateModal
          isOpen={!!editingPage}
          onClose={() => setEditingPage(null)}
          onSubmit={(dto) => handleUpdate(editingPage.id, dto)}
          isLoading={updateMutation.isPending}
          initialData={editingPage}
          isEdit
        />
      )}
    </div>
  )
}
