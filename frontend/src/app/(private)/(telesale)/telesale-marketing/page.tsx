"use client"

import type { TelesalesTask } from "@/features/telesales/types"
import { useCallback, useMemo, useState } from "react"
import { LuLoader } from "react-icons/lu"
import { MdAdd } from "react-icons/md"
import RecentActivitiesButton from "../telesale/components/RecentActivitiesButton"
import {
  TelesalesModalsProvider,
  useTelesalesModals,
} from "../telesale/contexts/TelesalesModalsContext"
import { TelesalesUserSettingsProvider } from "../telesale/contexts/TelesalesUserSettingsContext"
import ModalNoteMarketing from "./components/ModalNoteMarketing"
import ModalOrderMarketing from "./components/ModalOrderMarketing"
import ModalTaskMarketing from "./components/ModalTaskMarketing"
import ModalChangeAdsUser from "./components/ModalChangeAdsUser"
import TaskCard from "./components/TaskCard"
import MarketingHeaderSearch from "./components/MarketingHeaderSearch"
import {
  TelesalesMarketingTasksProvider,
  useTelesalesMarketingTasks,
} from "./contexts/TelesalesMarketingTasksContext"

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
    total,
    isLoadingMore,
    loadMore,
  } = useTelesalesMarketingTasks()
  const {
    isCreateTaskModalOpen,
    openCreateTaskModal,
    closeCreateTaskModal,
    openNotesModal,
    orderTask,
    openOrderModal,
    closeOrderModal,
  } = useTelesalesModals()

  const [taskToEditAds, setTaskToEditAds] = useState<TelesalesTask | null>(null)

  const handleCreateTaskSuccess = useCallback(() => {
    refresh()
  }, [refresh])

  const handleTaskUpdated = useCallback(
    (updatedTask: TelesalesTask) => {
      updateTask(updatedTask)
    },
    [updateTask],
  )

  const disabled = useMemo(() => {
    return !hasMore || isLoadingMore || isLoading
  }, [hasMore, isLoading, isLoadingMore])

  return (
    <div className="h-screen-minus-header flex flex-col overflow-hidden">
      {/* Header Search Component */}
      <div className="h-[57px] p-content border-b border-line">
        <MarketingHeaderSearch
          filters={filters}
          onFiltersChange={setFilters}
          onReloadData={reloadData}
        />
      </div>

      {/* Content - Table Layout */}
      <div className="flex-1 overflow-hidden flex flex-col p-content">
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
          <div className="border border-line rounded-df overflow-hidden bg-white h-full flex flex-col">
            <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar">
              <table className="w-full border-separate border-spacing-0 table-fixed">
                <colgroup>
                  {/* trạng thái TN */}
                  <col style={{ width: "6px" }} /> 

                  {/* hành động */}
                  <col style={{ width: "80px" }} />
                  
                  {/* loại TN */}
                  <col style={{ width: "200px" }} />

                  {/* nguồn dữ liệu */}
                  <col style={{ width: "250px" }} />

                  {/* khách hàng */}
                  <col style={{ width: "180px" }} />

                  {/* nhân viên xử lý */}
                  <col style={{ width: "150px" }} />

                  {/* Ghi chú TN */}
                  <col style={{ width: "150px" }} />

                  {/* kết quả TN */}
                  <col style={{ width: "120px" }} />

                  {/* đơn hàng */}
                  <col style={{ width: "120px" }} />

                  {/* sản phẩm trong đơn */}
                  <col style={{ width: "320px" }} />
                </colgroup>
                <thead className="sticky top-0 z-[50] bg-slate-100 text-slate-800 text-[0.8rem] font-semibold tracking-tight">
                  <tr>
                    <th className="px-0 py-2.5 border-r border-b border-line text-center w-[6px]"></th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Hành động
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Loại TN
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Nguồn dữ liệu
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Khách hàng
                    </th>
                    
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Nhân viên xử lý
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Ghi chú TN
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-left">
                      Kết quả TN
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-center">
                      Đơn hàng
                    </th>
                    <th className="px-2 py-2.5 border-r border-b border-line text-center">
                      Sản phẩm trong đơn
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onOpenNotesModal={openNotesModal}
                      onOpenOrderModal={openOrderModal}
                      onEditAdsUser={() => setTaskToEditAds(task)}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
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
              <div className="flex items-center gap-2 text-[0.75rem] text-slate-700 font-semibold">
                <LuLoader size={16} className="animate-spin" />
                <span>Đang tải dữ liệu...</span>
              </div>
            ) : (
              tasks.length > 0 && (
                <div className="text-[0.75rem] text-slate-800 font-semibold">
                  Đang hiển thị {tasks.length} kết quả trong {total} kết quả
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

      {/* Notes Modal */}
      <ModalNoteMarketing />

        {/* Order Modal - Read Only */}
      <ModalOrderMarketing task={orderTask} isOpen={!!orderTask} onClose={closeOrderModal} readOnly={true} />

           <ModalChangeAdsUser 
        isOpen={!!taskToEditAds}
        onClose={() => setTaskToEditAds(null)}
        task={taskToEditAds}
        onSuccess={() => {
            refresh()
        }}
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
    <TelesalesUserSettingsProvider skipProducts={true}>{children}</TelesalesUserSettingsProvider>
  )
}

// Wrapper component để lấy tasks từ context và pass vào ModalsProvider
function TelesalesModalsProviderWrapper({ children }: { children: React.ReactNode }) {
  const { tasks } = useTelesalesMarketingTasks()
  return <TelesalesModalsProvider tasks={tasks}>{children}</TelesalesModalsProvider>
}
