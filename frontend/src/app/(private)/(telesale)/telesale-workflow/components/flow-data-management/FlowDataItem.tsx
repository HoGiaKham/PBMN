"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import Button from "@/components/common/button/Button"
import {
  ApproveStatus,
  TelesalesFlowDataType,
  type TelesalesFlowData,
} from "@/features/telesales-flow-data"
import clsx from "clsx"
import { memo, useMemo } from "react"
import { LuExternalLink, LuX } from "react-icons/lu"

interface FlowDataItemProps {
  item: TelesalesFlowData
  selectedFlowId: string
  flows?: Array<{ id: string; name: string }>
  onFlowChange: (itemId: string, flowId: string) => void
  onApprove: (itemId: string) => void
  onReject: (itemId: string) => void
  isApproving: boolean
  isRejecting: boolean
}

function FlowDataItem({
  item,
  selectedFlowId,
  flows = [],
  onFlowChange,
  onApprove,
  onReject,
  isApproving,
  isRejecting,
}: FlowDataItemProps) {
  // Memoize computed values
  const displayName = useMemo(
    () =>
      item.name || (item.type === TelesalesFlowDataType.LADI_PAGE ? "Ladi Page" : "Nguồn dữ liệu"),
    [item.name, item.type],
  )

  const typeLabel = useMemo(
    () => (item.type === TelesalesFlowDataType.HOTLINE ? "Hotline" : "Ladi Page"),
    [item.type],
  )

  const typeClassName = useMemo(
    () =>
      clsx(
        "text-[0.7rem] px-2 py-0.5 rounded-full font-medium shrink-0",
        item.type === TelesalesFlowDataType.HOTLINE
          ? "bg-blue-700 text-white"
          : "bg-purple-700 text-white",
      ),
    [item.type],
  )

  const borderClassName = useMemo(
    () =>
      clsx(
        "rounded-df p-2 transition-all bg-white border",
        item.approveStatus === ApproveStatus.WAITING_APPROVAL
          ? "border-l-[5px] border-l-red-600 border-t-red-600 border-r-red-600 border-b-red-600 hover:border-red-700 hover:shadow-md"
          : item.approveStatus === ApproveStatus.APPROVED
            ? "border-l-[5px] border-l-green-600 border-t-green-600 border-r-green-600 border-b-green-600 hover:border-green-700 hover:shadow-md"
            : item.approveStatus === ApproveStatus.REJECTED
              ? "border-l-[5px] border-l-orange-600 border-t-orange-600 border-r-orange-600 border-b-orange-600 hover:border-orange-700 hover:shadow-md"
              : "border-l-[5px] border-l-gray-400 border-t-gray-400 border-r-gray-400 border-b-gray-400 hover:border-gray-500 hover:shadow-md",
      ),
    [item.approveStatus],
  )

  const statusBadgeClassName = useMemo(
    () =>
      clsx(
        "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
        item.approveStatus === ApproveStatus.APPROVED
          ? "bg-blue-50 text-blue-700"
          : item.approveStatus === ApproveStatus.WAITING_APPROVAL
            ? "bg-orange-50 text-orange-700"
            : item.approveStatus === ApproveStatus.REJECTED
              ? "bg-red-50 text-red-700"
              : "bg-gray-100 text-slate-600",
      ),
    [item.approveStatus],
  )

  const statusText = useMemo(
    () =>
      item.approveStatus === ApproveStatus.APPROVED
        ? "Đã duyệt"
        : item.approveStatus === ApproveStatus.WAITING_APPROVAL
          ? "Đã gửi phê duyệt"
          : item.approveStatus === ApproveStatus.REJECTED
            ? "Đã từ chối"
            : "Chưa duyệt",
    [item.approveStatus],
  )

  const dropdownOptions = useMemo(() => [{ id: "", name: "-- Chọn Flow --" }, ...flows], [flows])

  const showRejectButton = useMemo(
    () =>
      item.approveStatus === ApproveStatus.WAITING_APPROVAL ||
      item.approveStatus === ApproveStatus.APPROVED,
    [item.approveStatus],
  )

  const isApproveDisabled = useMemo(
    () => item.approveStatus !== ApproveStatus.WAITING_APPROVAL || isApproving || !selectedFlowId,
    [item.approveStatus, isApproving, selectedFlowId],
  )

  const currentFlowId = useMemo(
    () => selectedFlowId || item.flowId || "",
    [selectedFlowId, item.flowId],
  )

  return (
    <div className={borderClassName}>
      {/* Header: Name and Type */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="font-semibold text-sm truncate text-slate-800 flex-1">{displayName}</div>
        <span className={typeClassName}>{typeLabel}</span>
      </div>

      {/* Link (for Ladi Page) */}
      <div className="mb-2 min-h-[20px] max-h-[20px] flex items-center">
        {item.type === TelesalesFlowDataType.LADI_PAGE && item.metadata?.link ? (
          <a
            href={item.metadata.link}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[0.775rem] text-blue-600 hover:underline truncate flex items-center gap-1"
          >
            <span className="truncate">{item.metadata.link}</span>
            <LuExternalLink className="w-[13px] h-[13px] min-w-[13px] min-h-[13px]" />
          </a>
        ) : (
          <span className="text-[0.775rem] text-gray-400 italic">Không có thông tin</span>
        )}
      </div>

      {/* Owner */}
      {item.user?.fullName && (
        <div className="mb-2">
          <div className="text-[0.775rem] font-semibold text-slate-600 truncate">
            Nhân viên: {item.user.fullName}
          </div>
        </div>
      )}

      {/* Status badges */}
      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span
          className={clsx(
            "text-[0.7rem] px-2 py-0.5 rounded-full font-medium",
            item.isActive ? "bg-green-50 text-green-700" : "bg-gray-100 text-slate-600",
          )}
        >
          {item.isActive ? "Hoạt động" : "Tạm dừng"}
        </span>
        <span className={statusBadgeClassName}>{statusText}</span>
      </div>

      {/* Actions */}
      <div className="pt-2 border-t border-line space-y-2">
        <DefaultSelectDropdown
          value={currentFlowId}
          options={dropdownOptions}
          onChange={(flow) => onFlowChange(item.id, flow?.id || "")}
          getLabel={(flow) => flow.name}
          getValue={(flow) => flow.id}
          placeholder="-- Chọn Flow --"
          className="w-full"
          buttonClassName="w-full text-[0.75rem] px-2 py-1.5"
          searchable
          searchPlaceholder="Tìm kiếm flow..."
          disabled={item.approveStatus !== ApproveStatus.WAITING_APPROVAL}
        />
        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={() => onApprove(item.id)}
            disabled={isApproveDisabled}
            className="flex-1 flex items-center justify-center !text-[0.75rem]"
          >
            Phê duyệt
          </Button>
          {showRejectButton && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onReject(item.id)}
              disabled={isRejecting}
              className="!text-[0.75rem] px-2"
              title="Từ chối phê duyệt"
            >
              <LuX size={16} />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// Memoize component with custom comparison
export default memo(FlowDataItem, (prevProps, nextProps) => {
  // Compare primitive values
  if (
    prevProps.item.id !== nextProps.item.id ||
    prevProps.item.approveStatus !== nextProps.item.approveStatus ||
    prevProps.item.isActive !== nextProps.item.isActive ||
    prevProps.item.name !== nextProps.item.name ||
    prevProps.item.type !== nextProps.item.type ||
    prevProps.item.flowId !== nextProps.item.flowId ||
    prevProps.selectedFlowId !== nextProps.selectedFlowId ||
    prevProps.isApproving !== nextProps.isApproving ||
    prevProps.isRejecting !== nextProps.isRejecting
  ) {
    return false // Re-render
  }

  // Compare metadata.link (for Ladi Page)
  if (prevProps.item.metadata?.link !== nextProps.item.metadata?.link) {
    return false
  }

  // Compare user.fullName
  if (prevProps.item.user?.fullName !== nextProps.item.user?.fullName) {
    return false
  }

  // Compare flows array length (shallow comparison)
  if (prevProps.flows?.length !== nextProps.flows?.length) {
    return false
  }

  // If all checks pass, skip re-render
  return true
})
