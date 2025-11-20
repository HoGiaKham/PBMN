import clsx from "clsx"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { formatDate } from "@/lib/server"
import {
  TelesalesTask,
  TelesalesTaskMessageMetadata,
} from "@/features/telesales/types"
import { ActivityByStatus } from "@/features/telesales/types/telesales-user-settings.type"
import NotesPreview from "./NotesPreview"
import SourceCell from "./SourceCell"

interface Option {
  label: string
  value: string
}

interface TaskTableRowProps {
  task: TelesalesTask
  index: number
  isSelected: boolean
  onToggleSelect: (taskId: string) => void
  onOpenOrderModal: (task: TelesalesTask) => void
  onOpenNotesModal: (taskId: string) => void
  onAssigneeChange: (task: TelesalesTask, newUserId?: string | null) => void
  onActionChange: (task: TelesalesTask, activityId?: string | null) => void
  userOptions: Option[]
  activityOptions: ActivityByStatus[]
  assigneeLoading: boolean
  actionUpdating: boolean
}

export default function TaskTableRow({
  task,
  index,
  isSelected,
  onToggleSelect,
  onOpenOrderModal,
  onOpenNotesModal,
  onAssigneeChange,
  onActionChange,
  userOptions,
  activityOptions,
  assigneeLoading,
  actionUpdating,
}: TaskTableRowProps) {
  const metadata = task.metadata as TelesalesTaskMessageMetadata | undefined
  const customerMessage = metadata?.text
  const orderCode =
    typeof metadata?.orderCode === "string"
      ? metadata.orderCode
      : typeof (metadata as any)?.order?.code === "string"
        ? (metadata as any).order.code
        : undefined
  const shippingStatus =
    typeof metadata?.shippingStatus === "string"
      ? metadata.shippingStatus
      : typeof (metadata as any)?.order?.shippingStatus === "string"
        ? (metadata as any).order.shippingStatus
        : undefined
  const assigneeValue = task.assignedUserId ?? null
  const actionPlaceholder = task.action?.label || "Chọn hành động"
  
  return (
    <tr
      className={clsx(
        "hover:bg-blue-50/30 transition-colors divide-x divide-line",
        "border-b border-line",
      )}
    >
      <td className="px-2 py-2 text-center align-top">
        <div className="flex items-center justify-center gap-1 text-xs text-slate-500">
          <span>{index + 1}</span>
        </div>
      </td>
      <td className="px-2 py-2 text-center align-top">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(task.id)}
          className="cursor-pointer"
        />
      </td>
      <td className="px-2 py-2 align-top">
        <SourceCell sourceType={task.sourceType} metadata={metadata} />
      </td>
      <td className="px-2 py-2 align-top">
        {orderCode ? (
          <div className="flex flex-col gap-1">
            <div className="text-xs font-mono text-slate-800 truncate">{orderCode}</div>
            <button
              type="button"
              onClick={() => onOpenOrderModal(task)}
              className="text-[0.7rem] font-medium text-primary hover:text-primary-dark transition-colors text-left"
            >
              Cập nhật đơn
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenOrderModal(task)}
            className="px-3 py-1 rounded-sm text-[0.725rem] font-semibold bg-primary text-white min-w-max w-full hover:text-primary-dark transition-colors"
          >
            Tạo đơn hàng
          </button>
        )}
      </td>
      <td className="px-2 py-2 align-top">
        <div className="flex flex-col gap-1">
          <div className="text-[0.85rem] text-slate-800 font-semibold truncate" title={task.customerName || undefined}>
            {task.customerName || "-"}
          </div>
          <div className="text-[0.75rem] text-blue-700 font-medium">{task.phone || "-"}</div>
        </div>
      </td>
      <td className="px-2 py-2 align-top">
        {customerMessage ? (
          <textarea
            readOnly
            value={customerMessage}
            className="w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 resize-none focus:outline-none"
            rows={2}
          />
        ) : (
          <span className="text-xs text-slate-400">Không có tin nhắn</span>
        )}
      </td>
      <td className="px-2 py-2 align-top">
        <DefaultSelectDropdown
          options={userOptions}
          value={assigneeValue}
          getLabel={(opt) => opt.label}
          getValue={(opt) => opt.value}
          onChange={(opt) => onAssigneeChange(task, opt?.value)}
          placeholder={
            task.assignedUser?.fullName ||
            task.assignedUser?.username ||
            "Chọn người đảm nhận"
          }
          searchable
          disabled={assigneeLoading || userOptions.length === 0}
          buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto"
          labelTextClassName="!text-[0.775rem]"
          dropdownClassName="!w-auto !min-w-[250px]"
          optionTextClassName="!text-[0.775rem]"
          labelClassName="!py-1.5 !px-2"
        />
      </td>
      <td className="px-2 py-2 align-top">
        <div className="flex flex-col gap-1">
          <span className={clsx("font-semibold text-[0.825rem]",
            task.isPendingInteraction ? "text-red-700" : "text-slate-700"
          )}>
            {task.status?.label || "-"}
          </span>
          {task.isPendingInteraction && (
            <span className="italic inline-flex items-center gap-1 text-[0.65rem] font-medium text-red-700">
              Chưa tương tác
            </span>
          )}
          {task.isComplete && (
            <span className="italic inline-flex items-center gap-1 text-[0.65rem] font-medium text-emerald-700">
              Đã hoàn tất
            </span>
          )}
        </div>
      </td>
      <td className="px-2 py-2 align-top">
        <DefaultSelectDropdown
          options={activityOptions}
          value={task.actionId ?? null}
          getLabel={(opt) => opt.action?.label ?? ""}
          getValue={(opt) => opt.id}
          onChange={(opt) => onActionChange(task, opt?.id)}
          placeholder={
            activityOptions.length === 0 ? "Đang tải hành động..." : actionPlaceholder
          }
          searchable={false}
          disabled={actionUpdating}
          buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto"
          labelTextClassName="!text-[0.775rem]"
          dropdownClassName="!w-auto !min-w-[250px]"
          optionTextClassName="!text-[0.775rem]"
          labelClassName="!py-1.5 !px-2"
        />
      </td>
      <td className="px-2 py-2 align-top">
        <NotesPreview task={task} onOpen={() => onOpenNotesModal(task.id)} />
      </td>
      <td className="px-2 py-2 align-top">
        {shippingStatus ? (
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
            {shippingStatus}
          </span>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        )}
      </td>
      <td className="px-2 py-2 align-top">
        <div className="text-xs text-slate-400 italic">Đang cập nhật sản phẩm</div>
      </td>
      <td className="px-2 py-2 align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
      <td className="px-2 py-2 align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
    </tr>
  )
}

