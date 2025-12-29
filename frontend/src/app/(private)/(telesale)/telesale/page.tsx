"use client"

import { EmptyState } from "@/components/common/CommonStates"
import type { TelesalesTask } from "@/features/telesales/types"
import { useCallback, useMemo, useState } from "react"
import { LuLoader } from "react-icons/lu"
import { MdAdd, MdDelete } from "react-icons/md"
import { deleteTelesalesTasks } from "@/features/telesales/services/telesales-task.service"
import { showToast } from "@/components/common/ToastMessage"
import { useQueryClient } from "@tanstack/react-query"
import ModalCustomer from "./components/ModalCustomer"
import ModalNote from "./components/ModalNote"
import ModalOrder from "./components/ModalOrder"
import ModalTask from "./components/ModalTask"
import ModalTaskLog from "./components/ModalTaskLog"
import RecentActivitiesButton from "./components/RecentActivitiesButton"
import TelesaleHeaderSearch from "./components/TelesaleHeaderSearch"
import TelesalesTaskTable from "./components/TelesalesTaskTable"
import { TelesalesModalsProvider, useTelesalesModals } from "./contexts/TelesalesModalsContext"
import { TelesalesTasksProvider, useTelesalesTasks } from "./contexts/TelesalesTasksContext"
import {
  TelesalesUserSettingsProvider,
  useTelesalesUserSettings,
} from "./contexts/TelesalesUserSettingsContext"

function TelesalePageContent() {
  const {
    tasks,
    isLoading,
    refresh,
    reloadData,
    updateTask,
    filters,
    setFilters,
    hasMore,
    total,
    isLoadingMore,
    loadMore,
  } = useTelesalesTasks()
  const { userSettings, isLoading: isLoadingSettings } = useTelesalesUserSettings()
  const {
    orderTask,
    closeOrderModal,
    customerLookupTask,
    closeCustomerLookup,
    isCreateTaskModalOpen,
    openCreateTaskModal,
    closeCreateTaskModal,
  } = useTelesalesModals()

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([])
  const [isDeleting, setIsDeleting] = useState(false)
  const queryClient = useQueryClient()

  const disabled = useMemo(() => {
    return !hasMore || isLoadingMore || isLoading
  }, [hasMore, isLoading, isLoadingMore])

  const handleCreateTaskSuccess = useCallback(() => {
    // Refresh data sau khi tạo task thành công
    refresh()
  }, [refresh])

  const handleDeleteTasks = useCallback(async () => {
    if (selectedTaskIds.length === 0) return

    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa ${selectedTaskIds.length} task${selectedTaskIds.length > 1 ? "s" : ""} đã chọn?`,
    )
    if (!confirmed) return

    setIsDeleting(true)
    try {
      const result = await deleteTelesalesTasks(selectedTaskIds)
      showToast({
        type: "SUCCESS",
        status: "success",
        title: result.message || "Xóa thành công",
      })
      setSelectedTaskIds([])
      refresh()
      queryClient.invalidateQueries({ queryKey: ["telesales-tasks"] })
      queryClient.invalidateQueries({ queryKey: ["telesales-task-statistics"] })
    } catch (error: any) {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Xóa thất bại",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setIsDeleting(false)
    }
  }, [selectedTaskIds, refresh, queryClient])

  const handleTaskUpdated = useCallback(
    (updatedTask: TelesalesTask) => {
      updateTask(updatedTask)
    },
    [updateTask],
  )

  // Kiểm tra nếu user không tham gia flow nào
  const hasNoFlows = !isLoadingSettings && (!userSettings?.flows || userSettings.flows.length === 0)

  if (hasNoFlows) {
    return (
      <EmptyState
        title="Bạn chưa tham gia flow nào"
        subtitle="Vui lòng liên hệ quản trị viên để được thêm vào flow telesales để sử dụng tính năng này."
      />
    )
  }

  return (
    <div className="h-screen-minus-header flex flex-col overflow-hidden">
      {/* Header Search Component */}
      <div className="h-[57px] p-content border-b border-line">
        <TelesaleHeaderSearch
          filters={filters}
          onFiltersChange={setFilters}
          loading={isLoading}
          onRefresh={refresh}
          onReloadData={reloadData}
        />
      </div>

    {/* Content */}
      <div className="flex-1 h-[calc(100%-57px-60px)]">
        {/* Table */}
        <TelesalesTaskTable
          onSelectedTasksChange={setSelectedTaskIds}
          onTaskUpdated={handleTaskUpdated}
        />
      </div>

      {/* Footer */}
      <div className="h-[60px] w-full border-t border-line bg-slate-50 shrink-0">
        <div className="h-full px-4 flex items-center justify-between">
          {/* Left side: Status info */}
          <div className="flex items-center gap-4">

            {/* Load More Button */}
            <button
              onClick={loadMore}
              disabled={disabled}
              className="outline-none flex items-center gap-1.5 px-3 py-2 border border-line bg-white text-slate-800 rounded-df transition-colors font-semibold shadow-sm text-[0.8rem]"
            >
              {isLoadingMore ? (
                <>
                  <span className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                  <span>Đang tải...</span>
                </>
              ) : (
                "Tải thêm"
              )}
            </button>

            {/* Data count or loading */}
            {isLoading ? (
              <div className="flex items-center gap-2 text-[0.75rem] text-slate-600">
                <LuLoader size={16} className="animate-spin" />
                <span>Đang tải dữ liệu...</span>
              </div>
            ) : (
              tasks.length > 0 && (
                <div className="text-[0.75rem] text-slate-600 font-medium">
                  Đang hiển thị {tasks.length} kết quả trong {total} kết quả
                </div>
              )
            )}
          </div>

          {/* Right side: Actions */}
          <div className="flex items-center gap-3">
            {/* Delete Button - chỉ hiện khi có task được chọn */}
            {selectedTaskIds.length > 0 && (
              <button
                onClick={handleDeleteTasks}
                disabled={isDeleting || isLoading}
                className="outline-none flex items-center gap-1.5 px-3 py-2 border border-red-300 bg-red-50 text-red-700 rounded-df transition-colors font-semibold shadow-sm text-[0.8rem] hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <span className="w-3 h-3 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <MdDelete size={18} />
                    <span>Xóa ({selectedTaskIds.length})</span>
                  </>
                )}
              </button>
            )}
            {/* Recent Activities Button */}
            <RecentActivitiesButton />
            {/* <button
              type="button"
              tabIndex={-1}
              onClick={openCreateTaskModal}
              className="outline-none flex items-center gap-1.5 px-3 py-2 bg-primary text-white rounded-df hover:bg-primary-hover transition-colors font-semibold shadow-sm text-[0.8rem]"
              title="Tạo tác nghiệp mới"
            >
              <MdAdd size={18} />
              <span>Tạo tác nghiệp</span>
            </button> */}
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      <ModalTask
        isOpen={isCreateTaskModalOpen}
        onClose={closeCreateTaskModal}
        onSuccess={handleCreateTaskSuccess}
      />

      {/* Order Modal */}
      <ModalOrder task={orderTask} isOpen={!!orderTask} onClose={closeOrderModal} />

      {/* Customer Lookup Modal */}
      <ModalCustomer
        task={customerLookupTask}
        isOpen={!!customerLookupTask}
        onClose={closeCustomerLookup}
      />

      {/* Notes Modal */}
      <ModalNote />

      {/* Task Logs Modal */}
      <ModalTaskLog />
    </div>
  )
}

export default function TelesalePage() {
  return (
    <TelesalesUserSettingsProvider>
      <TelesalesTasksProvider>
        <TelesalesModalsProviderWrapper>
          <TelesalePageContent />
        </TelesalesModalsProviderWrapper>
      </TelesalesTasksProvider>
    </TelesalesUserSettingsProvider>
  )
}

// Wrapper component để lấy tasks từ context và pass vào ModalsProvider
function TelesalesModalsProviderWrapper({ children }: { children: React.ReactNode }) {
  const { tasks } = useTelesalesTasks()
  return <TelesalesModalsProvider tasks={tasks}>{children}</TelesalesModalsProvider>
}
