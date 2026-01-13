"use client"

import type { TelesalesFlowData } from "@/features/telesales-flow-data"
import { ApproveStatus } from "@/features/telesales-flow-data"
import { LuPencil, LuTrash2, LuSend, LuExternalLink } from "react-icons/lu"
import clsx from "clsx"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useTelesalesFlowAssignmentsQuery } from "@/hooks/queries/useTelesalesFlowAssignmentQuery"
import { useMemo } from "react"

interface DataSourceItemProps {
  data: TelesalesFlowData
  onEdit: (data: TelesalesFlowData) => void
  onDelete: (id: string) => void
  onRequestApproval: (id: string) => void
  onUpdateFlow?: (id: string, flowId: string | undefined) => void
}

export default function DataSourceItem({
  data,
  onEdit,
  onDelete,
  onRequestApproval,
  onUpdateFlow,
}: DataSourceItemProps) {
  const { data: flows } = useTelesalesFlowAssignmentsQuery()

  const flowOptions = useMemo(() => {
    if (!flows) return []
    return [{ id: "", name: "-- Chưa chọn Flow --" }, ...flows]
  }, [flows])

  const handleFlowChange = (flow: { id: string; name: string } | null) => {
    if (onUpdateFlow) {
      const newFlowId = flow?.id && flow.id !== "" ? flow.id : undefined
      onUpdateFlow(data.id, newFlowId)
    }
  }

  return (
    <div
      className={clsx(
        "relative overflow-hidden rounded-df border transition-all group bg-white border-line hover:border-primary hover:shadow-md",
      )}
    >
      <div className="p-2">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex-1 min-w-0 flex items-center gap-2">
            <h3 className="flex-1 text-[0.8rem] font-bold text-slate-900 truncate">
              {data.name || "Nguồn dữ liệu"}
            </h3>
            <span className="text-[0.7rem] px-2 py-0.5 rounded-full font-medium bg-blue-50 text-blue-700 shrink-0">
              {data.type === "hotline"
                ? "Hotline"
                : data.type === "ladi_page"
                  ? "Ladi Page"
                  : "Khác"}
            </span>
          </div>
        </div>

        {/* Flow Selection */}
        {onUpdateFlow && (
          <div className="mb-2">
            <DefaultSelectDropdown
              value={data.flowId || ""}
              options={flowOptions}
              onChange={handleFlowChange}
              getLabel={(flow) => flow.name}
              getValue={(flow) => flow.id}
              placeholder="Chọn Flow..."
              className="w-full"
              buttonClassName="w-full h-7 px-2 text-[0.7rem] border border-gray-300 rounded flex items-center justify-between bg-white hover:border-primary transition"
              searchable
              closeAfterSelect
              usePortal
              labelTextClassName="!text-[0.7rem]"
            />
          </div>
        )}

        {/* Link preview cho Ladi Page */}
        {data.type === "ladi_page" && data.metadata?.link && (
          <div className="mb-2">
            <a
              href={data.metadata.link}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-[0.775rem] text-slate-600 font-semibold hover:underline truncate flex items-center gap-1"
            >
              <span className="truncate">{data.metadata.link}</span>
              <LuExternalLink className="w-[13px] h-[13px] min-w-[13px] min-h-[13px]" />
            </a>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between p-2 border-t border-line">
        <div className="flex items-center gap-2">
          <span
            className={clsx(
              "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
              data.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-slate-600",
            )}
          >
            {data.isActive ? "Hoạt động" : "Tạm dừng"}
          </span>
          <span
            className={clsx(
              "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
              data.approveStatus === ApproveStatus.APPROVED
                ? "bg-blue-50 text-blue-700"
                : data.approveStatus === ApproveStatus.WAITING_APPROVAL
                  ? "bg-orange-50 text-orange-700"
                  : "bg-gray-100 text-slate-600",
            )}
          >
            {data.approveStatus === ApproveStatus.APPROVED
              ? "Đã duyệt"
              : data.approveStatus === ApproveStatus.WAITING_APPROVAL
                ? "Đã gửi phê duyệt"
                : "Chưa duyệt"}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {data.approveStatus === ApproveStatus.PENDING && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onRequestApproval(data.id)
              }}
              className="outline-none p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded transition"
              title="Gửi duyệt"
            >
              <LuSend size={16} />
            </button>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation()
              onEdit(data)
            }}
            className="outline-none p-1.5 text-slate-600 hover:text-primary hover:bg-primary-bg rounded transition"
            title="Chỉnh sửa"
          >
            <LuPencil size={16} />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onDelete(data.id)
            }}
            className="outline-none p-1.5 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded transition"
            title="Xóa"
          >
            <LuTrash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
