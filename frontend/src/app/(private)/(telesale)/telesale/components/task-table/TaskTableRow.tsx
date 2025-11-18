import clsx from "clsx"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { formatDate } from "@/lib/server"
import {
  TelesalesTask,
  TelesalesTaskActivity,
  TelesalesTaskMessageMetadata,
} from "@/features/telesales/types"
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
  activityOptions: TelesalesTaskActivity[]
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
  const actionPlaceholder = task.action?.name || "Chọn hành động"
  const isPending = Boolean(task.isPendingInteraction)

  return (
    <tr
      className={clsx(
        "hover:bg-blue-50/30 transition-colors divide-x divide-line",
        "border-b border-line",
      )}
    >
      <td className="px-2 py-2 text-center align-top">
        <div className="flex items-center justify-center gap-1 text-xs text-gray-500">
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
            <div className="text-xs font-mono text-gray-800 truncate">{orderCode}</div>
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
            className="p-0 text-[0.7rem] font-medium text-primary hover:text-primary-dark transition-colors"
          >
            Tạo đơn hàng
          </button>
        )}
      </td>
      <td className="px-2 py-2 align-top">
        <div className="flex flex-col gap-1">
          <div className="text-xs text-gray-800 font-medium truncate" title={task.customerName || undefined}>
            {task.customerName || "-"}
          </div>
          <div className="text-xs text-blue-600 font-medium">{task.phone || "-"}</div>
        </div>
      </td>
      <td className="px-2 py-2 align-top">
        {customerMessage ? (
          <textarea
            readOnly
            value={customerMessage}
            className="w-full text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded px-2 py-1.5 resize-none focus:outline-none"
            rows={3}
            style={{ minHeight: "60px" }}
          />
        ) : (
          <span className="text-xs text-gray-400">Không có tin nhắn</span>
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
          buttonClassName="!py-1.5 !min-h-[32px] text-[0.7rem]"
          dropdownClassName="!w-auto !min-w-[250px]"
          labelClassName="text-[0.7rem]"
          optionTextClassName="text-[0.7rem]"
        />
      </td>
      <td className="px-2 py-2 align-top">
        <div
          className={clsx(
            "flex flex-col gap-1 rounded border px-2 py-1 text-xs",
            isPending
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-slate-200 bg-slate-50 text-slate-700",
          )}
        >
          <span className="font-medium text-sm text-slate-800">
            {task.status?.label || "-"}
          </span>
          {task.isPendingInteraction && (
            <span className="inline-flex items-center gap-1 text-[0.65rem] font-medium">
              ⚠ Chưa tương tác
            </span>
          )}
          {task.isComplete && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[0.65rem] text-emerald-700">
              Đã hoàn tất
            </span>
          )}
        </div>
      </td>
      <td className="px-2 py-2 align-top">
        <DefaultSelectDropdown
          options={activityOptions}
          value={task.actionId ?? null}
          getLabel={(opt) => opt.action?.name || opt.toStatus.label}
          getValue={(opt) => opt.id}
          onChange={(opt) => onActionChange(task, opt?.id)}
          placeholder={
            activityOptions.length === 0 ? "Đang tải hành động..." : actionPlaceholder
          }
          searchable={false}
          disabled={actionUpdating}
          buttonClassName="!py-1.5 !min-h-[32px] text-[0.7rem]"
          dropdownClassName="!w-auto !min-w-[250px]"
          labelClassName="text-[0.7rem]"
          optionTextClassName="text-[0.7rem]"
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
          <span className="text-xs text-gray-400">-</span>
        )}
      </td>
      <td className="px-2 py-2 align-top">
        <div className="text-xs text-gray-400 italic">Đang cập nhật sản phẩm</div>
      </td>
      <td className="px-2 py-2 align-top">
        <div className="flex flex-col gap-0.5">
          <div className="text-xs text-gray-600">
            {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
          </div>
          <div className="text-xs text-gray-400">
            {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
          </div>
        </div>
      </td>
    </tr>
  )
}

