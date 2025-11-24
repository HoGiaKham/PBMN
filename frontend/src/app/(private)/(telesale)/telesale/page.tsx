"use client"

import { TelesalesTask } from "@/features/telesales/types"
import { useCallback, useState } from "react"
import { LuLoader } from "react-icons/lu"
import { MdAdd } from "react-icons/md"
import ModalCustomer from "./components/ModalCustomer"
import ModalOrder from "./components/ModalOrder"
import ModalTask from "./components/ModalTask"
import NotesModal from "./components/task-table/NotesModal"
import TaskLogsModal from "./components/task-table/TaskLogsModal"
import TelesaleHeaderSearch from "./components/TelesaleHeaderSearch"
import TelesalesTaskTable from "./components/TelesalesTaskTable"
import { EmptyState } from "@/components/common/CommonStates"
import { TelesalesModalsProvider, useTelesalesModals } from "./contexts/TelesalesModalsContext"
import { TelesalesTasksProvider, useTelesalesTasks } from "./contexts/TelesalesTasksContext"
import { TelesalesUserSettingsProvider, useTelesalesUserSettings } from "./contexts/TelesalesUserSettingsContext"

function TelesalePageContent() {
  const { tasks, isLoading, refresh, updateTask, filters, setFilters } = useTelesalesTasks()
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

  const [, setSelectedTaskIds] = useState<string[]>([])

  const handleCreateTaskSuccess = useCallback(() => {
    // Refresh data sau khi tạo task thành công
    refresh()
  }, [refresh])

  const handleTaskUpdated = useCallback((updatedTask: TelesalesTask) => {
    updateTask(updatedTask)
  }, [updateTask])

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
      <TelesaleHeaderSearch
        filters={filters}
        onFiltersChange={setFilters}
        loading={isLoading}
        onRefresh={refresh}
      />

      {/* Content */}
      <div className="flex-1 h-[calc(100%-60px)]">
        {/* Table */}
        <TelesalesTaskTable
          onSelectedTasksChange={setSelectedTaskIds}
          onTaskUpdated={handleTaskUpdated}
        />
      </div>

      {/* Footer */}
      <div className="h-[60px] w-full border-t border-line bg-slate-50 flex-shrink-0">
        <div className="h-full px-4 flex items-center justify-between">
          {/* Left side: Status info */}
          <div className="flex items-center gap-4">
            {/* Data count or loading */}
            {isLoading ? (
              <div className="flex items-center gap-2 text-[0.75rem] text-slate-600">
                <LuLoader size={16} className="animate-spin" />
                <span>Đang tải dữ liệu...</span>
              </div>
            ) : (
              tasks.length > 0 && (
                <div className="text-[0.75rem] text-slate-600 font-medium">
                  Đang hiển thị {tasks.length} kết quả
                </div>
              )
            )}
          </div>

          {/* Right side: Create Task Button */}
          <button
            onClick={openCreateTaskModal}
            className="z-40 flex items-center gap-1.5 px-3 py-2 bg-primary text-white rounded-full hover:bg-primary-hover transition-colors font-semibold shadow-sm text-[0.775rem]"
            title="Tạo tác nghiệp mới"
          >
            <MdAdd size={18} />
            <span>Tạo tác nghiệp</span>
          </button>
        </div>
      </div>

      {/* Create Task Modal */}
      <ModalTask
        isOpen={isCreateTaskModalOpen}
        onClose={closeCreateTaskModal}
        onSuccess={handleCreateTaskSuccess}
      />

      {/* Order Modal */}
      <ModalOrder
        task={orderTask}
        isOpen={!!orderTask}
        onClose={closeOrderModal}
      />

      {/* Customer Lookup Modal */}
      <ModalCustomer
        task={customerLookupTask}
        isOpen={!!customerLookupTask}
        onClose={closeCustomerLookup}
      />

      {/* Notes Modal */}
      <NotesModal />

      {/* Task Logs Modal */}
      <TaskLogsModal />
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
  return (
    <TelesalesModalsProvider tasks={tasks}>
      {children}
    </TelesalesModalsProvider>
  )
}
