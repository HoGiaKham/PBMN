"use client"

import StatusBadge from "@/components/common/StatusBadge"
import type { TelesalesFlowAssignment } from "@/features/telesales/types"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { formatDate } from "@/lib/server"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import type { Route } from "next"
import { useCallback } from "react"
import { FaPlus } from "react-icons/fa"
import { FiEdit3, FiLoader } from "react-icons/fi"
import { IoMdArrowBack } from "react-icons/io"
import { LuRefreshCw } from "react-icons/lu"
import AssignmentFlowEditorPanel from "./AssignmentFlowEditorPanel"

export default function AssignmentFlowTab() {
  const { data, isLoading, isFetching, refetch } = useTelesalesFlowAssignmentsQuery()
  const flows = data ?? []

  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const action = searchParams.get("action")
  const editorId = searchParams.get("id") ?? undefined
  const isAddMode = action === "add"
  const isEditMode = action === "edit" && !!editorId
  const showEditor = isAddMode || isEditMode
  const editorFlowId = isEditMode ? editorId : undefined

  const updateQuery = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "")
      Object.entries(updates).forEach(([key, value]) => {
        if (!value) {
          params.delete(key)
        } else {
          params.set(key, value)
        }
      })
      const queryString = params.toString()
      const url = `${pathname}${queryString ? `?${queryString}` : ""}` as Route
      router.replace(url)
    },
    [pathname, router, searchParams],
  )

  const handleOpenAdd = useCallback(() => {
    updateQuery({ action: "add", id: null })
  }, [updateQuery])

  const handleOpenEdit = useCallback(
    (id: string) => {
      updateQuery({ action: "edit", id })
    },
    [updateQuery],
  )

  const handleClosePanel = useCallback(() => {
    updateQuery({ action: null, id: null })
  }, [updateQuery])

  const handleSuccess = useCallback(
    (newFlowId?: string) => {
      if (newFlowId) {
        // After creating, refetch flows list then switch to edit mode with the new flow ID
        refetch().then(() => {
          updateQuery({ action: "edit", id: newFlowId })
        })
      } else {
        // After updating, refetch and show success message
        refetch()
      }
    },
    [updateQuery, refetch],
  )

  return (
    <div className="p-3 space-y-3 pb-[100px]">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-sm font-bold text-slate-800">
            {showEditor
              ? isEditMode
                ? "Chỉnh sửa luồng phân phối"
                : "Tạo luồng phân phối mới"
              : "Luồng phân phối dữ liệu"}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {showEditor
              ? isEditMode
                ? "Cập nhật cấu hình page, nhóm và thành viên được phân phối"
                : "Khai báo page, nhóm và thành viên xử lý telesale mới"
              : "Thiết lập mối liên hệ giữa page, nhóm và thành viên xử lý telesale"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {showEditor ? (
            <button
              type="button"
              onClick={handleClosePanel}
              className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <IoMdArrowBack size={14} />
              Trở về danh sách
            </button>
          ) : (
            <>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => refetch()}
                disabled={isFetching}
                className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-gray-700 bg-white hover:bg-gray-50 active:bg-gray-100 border border-gray-300 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-gray-400/50 disabled:opacity-50 disabled:cursor-not-allowed"
                title="Làm mới dữ liệu"
              >
                <LuRefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
                <span>Làm mới</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleOpenAdd}
                className="outline-none flex items-center gap-1.5 px-3 py-1.5 text-[0.8rem] font-semibold text-white bg-primary hover:bg-primary/90 active:bg-primary/95 rounded-df shadow-sm hover:shadow-md transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <FaPlus size={13} />
                <span>Thêm mới</span>
              </button>
            </>
          )}
        </div>
      </div>

      {showEditor ? (
        <AssignmentFlowEditorPanel
          action={isEditMode ? "edit" : "add"}
          flowId={editorFlowId}
          onClose={handleClosePanel}
          onSuccess={handleSuccess}
        />
      ) : (
        <div className="space-y-3">
          <FlowList flows={flows} isLoading={isLoading} onEdit={handleOpenEdit} />
        </div>
      )}
    </div>
  )
}

function FlowRow({ flow, onEdit }: { flow: TelesalesFlowAssignment; onEdit: () => void }) {
  return (
    <div className="rounded border border-line bg-white p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[0.9rem] font-semibold text-slate-800">{flow.name}</h3>

          <p className="text-[0.75rem] font-medium tracking-tight text-slate-500 mt-2.5">
            Cập nhật {formatDate(flow.updatedAt ?? flow.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            variant={flow.isActive ? "active" : "inactive"}
            label={flow.isActive ? "Đang hoạt động" : "Tạm dừng"}
          />
          <button
            type="button"
            onClick={onEdit}
            className="px-2.5 py-1.5 text-xs font-medium border border-line rounded flex items-center gap-1 hover:bg-slate-50"
          >
            <FiEdit3 size={14} />
            Chỉnh sửa
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-3 text-xs text-slate-600">
        <div>
          <p className="font-semibold text-slate-700 mb-2">Danh sách page</p>
          {flow.channels.length === 0 ? (
            <p className="text-slate-500">Chưa chọn page</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {flow.channels.slice(0, 5).map((item) => (
                <span
                  key={`${flow.id}-${item.channelId}`}
                  className="px-2 py-0.5 rounded border border-line bg-slate-50 text-slate-700"
                >
                  {item.providerName || item.channelId}
                </span>
              ))}
              {flow.channels.length > 5 && (
                <span className="px-2 py-0.5 rounded border border-line bg-slate-100 text-slate-600 font-medium">
                  +{flow.channels.length - 5}
                </span>
              )}
            </div>
          )}
        </div>
        <div>
          <p className="font-semibold text-slate-700 mb-2">Nhóm xử lý</p>
          {flow.groups.length === 0 ? (
            <p className="text-slate-500">Chưa gán nhóm</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {flow.groups.slice(0, 5).map((item) => (
                <span
                  key={`${flow.id}-${item.groupId}`}
                  className="px-2 py-0.5 rounded border border-line bg-slate-50 text-slate-700"
                >
                  {item.groupName || item.groupId}
                </span>
              ))}
              {flow.groups.length > 5 && (
                <span className="px-2 py-0.5 rounded border border-line bg-slate-100 text-slate-600 font-medium">
                  +{flow.groups.length - 5}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function FlowList({
  flows,
  isLoading,
  onEdit,
}: {
  flows: TelesalesFlowAssignment[]
  isLoading: boolean
  onEdit: (id: string) => void
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <FiLoader className="animate-spin" />
        Đang tải cấu hình luồng...
      </div>
    )
  }

  if (flows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-line p-6 text-[0.8rem] text-slate-500">
        Chưa có luồng phân phối nào. Nhấn &quot;Thêm luồng&quot; để bắt đầu cấu hình.
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {flows.map((flow) => (
        <FlowRow key={flow.id} flow={flow} onEdit={() => onEdit(flow.id)} />
      ))}
    </div>
  )
}
