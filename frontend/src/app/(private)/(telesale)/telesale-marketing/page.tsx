"use client"

import { EmptyState } from "@/components/common/CommonStates"
import type { TelesalesTask } from "@/features/telesales/types"
import { useCallback, useState } from "react"
import { LuLoader } from "react-icons/lu"
import { MdAdd } from "react-icons/md"
import ModalTaskMarketing from "./components/ModalTaskMarketing"
import RecentActivitiesButton from "../telesale/components/RecentActivitiesButton"
import TelesaleHeaderSearch from "../telesale/components/TelesaleHeaderSearch"
import { TelesalesModalsProvider, useTelesalesModals } from "../telesale/contexts/TelesalesModalsContext"
import {
  TelesalesUserSettingsProvider,
} from "../telesale/contexts/TelesalesUserSettingsContext"
import {
  TelesalesMarketingTasksProvider,
  useTelesalesMarketingTasks,
} from "./contexts/TelesalesMarketingTasksContext"
import TaskCard from "./components/TaskCard"

function TelesaleMarketingPageContent() {
  const {
    tasks,
    isLoading,
    refresh,
    reloadData,
    updateTask,
    filters,
    setFilters,
    hasMore,
    isLoadingMore,
    loadMore,
  } = useTelesalesMarketingTasks()
  const {
    isCreateTaskModalOpen,
    openCreateTaskModal,
    closeCreateTaskModal,
  } = useTelesalesModals()

  const handleCreateTaskSuccess = useCallback(() => {
    refresh()
  }, [refresh])

  const handleTaskUpdated = useCallback(
    (updatedTask: TelesalesTask) => {
      updateTask(updatedTask)
    },
    [updateTask],
  )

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

      {/* Content - Card Layout */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-content">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <LuLoader size={24} className="animate-spin text-primary" />
            <span className="ml-3 text-sm text-slate-600">Đang tải dữ liệu...</span>
          </div>
        ) : tasks.length === 0 ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <p className="text-slate-500 text-sm mb-2">Không có dữ liệu</p>
              <p className="text-slate-400 text-xs">Hãy thử thay đổi bộ lọc để tìm kiếm</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} />
            ))}
          </div>
        )}

        {/* Load More */}
        {hasMore && !isLoading && (
          <div className="flex justify-center py-4">
            <button
              onClick={loadMore}
              disabled={isLoadingMore}
              className="outline-none flex items-center gap-2 px-4 py-2 border border-line bg-white text-slate-800 rounded-md transition-colors font-medium shadow-sm text-sm hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoadingMore ? (
                <>
                  <span className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                  <span>Đang tải...</span>
                </>
              ) : (
                "Tải thêm"
              )}
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="h-[60px] w-full border-t border-line bg-slate-50 shrink-0">
        <div className="h-full px-4 flex items-center justify-between">
          {/* Left side: Status info */}
          <div className="flex items-center gap-4">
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

          {/* Right side: Actions */}
          <div className="flex items-center gap-3">
            <RecentActivitiesButton />
            <button
              type="button"
              tabIndex={-1}
              onClick={openCreateTaskModal}
              className="outline-none flex items-center gap-1.5 px-3 py-2 bg-primary text-white rounded-df hover:bg-primary-hover transition-colors font-semibold shadow-sm text-[0.8rem]"
              title="Tạo tác nghiệp mới"
            >
              <MdAdd size={18} />
              <span>Tạo tác nghiệp</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create Task Modal */}
      <ModalTaskMarketing
        isOpen={isCreateTaskModalOpen}
        onClose={closeCreateTaskModal}
        onSuccess={handleCreateTaskSuccess}
      />
    </div>
  )
}

export default function TelesaleMarketingPage() {
  return (
    <TelesalesUserSettingsProviderWrapper>
      <TelesalesMarketingTasksProvider>
        <TelesalesModalsProviderWrapper>
          <TelesaleMarketingPageContent />
        </TelesalesModalsProviderWrapper>
      </TelesalesMarketingTasksProvider>
    </TelesalesUserSettingsProviderWrapper>
  )
}

// Wrapper component để dùng TelesalesUserSettingsProvider với skipProducts = true
function TelesalesUserSettingsProviderWrapper({ children }: { children: React.ReactNode }) {
  return (
    <TelesalesUserSettingsProvider skipProducts={true}>
      {children}
    </TelesalesUserSettingsProvider>
  )
}

// Wrapper component để lấy tasks từ context và pass vào ModalsProvider
function TelesalesModalsProviderWrapper({ children }: { children: React.ReactNode }) {
  const { tasks } = useTelesalesMarketingTasks()
  return <TelesalesModalsProvider tasks={tasks}>{children}</TelesalesModalsProvider>
}

