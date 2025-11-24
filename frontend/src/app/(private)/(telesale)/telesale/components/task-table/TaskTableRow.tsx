import clsx from "clsx"
import React, { useState, useMemo, useEffect } from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { formatDate } from "@/lib/server"
import {
  TelesalesTask,
  TelesalesTaskMessageMetadata,
} from "@/features/telesales/types"
import { ActivityByStatus, TelesalesUserSettings } from "@/features/telesales/types/telesales-user-settings.type"
import NotesPreview from "./NotesPreview"
import SourceCell from "./SourceCell"
import { MdChevronRight, MdEdit, MdCheck, MdClose, MdSchedule, MdSearch, MdContentCopy } from "react-icons/md";
import { FaHeart } from "react-icons/fa";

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
  onOpenLogsModal: (taskId: string) => void
  onOpenCustomerLookup?: (task: TelesalesTask) => void
  onAssigneeChange: (task: TelesalesTask, newUserId?: string | null) => void
  onActionChange: (task: TelesalesTask, activityId?: string | null) => void
  userOptions: Option[]
  activityOptions: ActivityByStatus[]
  assigneeLoading: boolean
  actionUpdating: boolean
  userSettings?: TelesalesUserSettings
}

export default function TaskTableRow({
  task,
  index,
  isSelected,
  onToggleSelect,
  onOpenOrderModal,
  onOpenNotesModal,
  onOpenLogsModal,
  onOpenCustomerLookup,
  onAssigneeChange,
  onActionChange,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  userOptions, // Không sử dụng nữa, giờ dùng groupUserOptions từ userSettings.groups
  activityOptions,
  assigneeLoading,
  actionUpdating,
  userSettings,
}: TaskTableRowProps) {
  const [isEditingAssignee, setIsEditingAssignee] = useState(false)
  const [tempAssigneeValue, setTempAssigneeValue] = useState<string | null>(null)
  const [phoneCopied, setPhoneCopied] = useState(false)
  const metadata = task.metadata as TelesalesTaskMessageMetadata | undefined
  const customerMessage = metadata?.text
  // Check orderId từ task entity (ưu tiên)
  const hasOrder = !!task.orderId && !!task.order
  const orderNumber = task.order?.orderNumber
  const orderCode = orderNumber ? `#${orderNumber}` : undefined

  // Fallback: check từ metadata (backward compatibility)
  const metadataOrderCode =
    typeof metadata?.orderCode === "string"
      ? metadata.orderCode
      : typeof (metadata as any)?.order?.code === "string"
        ? (metadata as any).order.code
        : undefined

  const finalOrderCode = orderCode || metadataOrderCode

  const shippingStatus =
    typeof metadata?.shippingStatus === "string"
      ? metadata.shippingStatus
      : typeof (metadata as any)?.order?.shippingStatus === "string"
        ? (metadata as any).order.shippingStatus
        : undefined
  const assigneeValue = isEditingAssignee
    ? (tempAssigneeValue !== null ? tempAssigneeValue : task.assignedUserId ?? null)
    : (task.assignedUserId ?? null)
  const actionPlaceholder = task.action?.label || "Chọn hành động"

  // Lấy groupId từ task.groupUserId (groupUserId cũng là groupId)
  const taskGroupId = (task as any).groupUserId || null

  // Lấy users từ userSettings.groups dựa trên groupId của task
  const groupUserOptions = useMemo(() => {
    if (!userSettings?.groups || !taskGroupId) {
      return []
    }

    const group = userSettings.groups.find((g) => g.groupId === taskGroupId)
    if (!group) {
      return []
    }

    return group.users.map((user) => ({
      label: user.fullName || user.username || "Không có tên",
      value: user.userId,
    }))
  }, [userSettings?.groups, taskGroupId])

  // Lấy status label từ userSettings
  const getStatusLabel = (statusId: string): string => {
    if (!userSettings?.statuses) return statusId
    const status = userSettings.statuses.find((s) => s.id === statusId)
    return status?.label || statusId
  }

  const handleAssigneeChange = (newUserId?: string | null) => {
    // Chỉ cập nhật giá trị tạm thời, không gọi API ngay
    setTempAssigneeValue(newUserId ?? null)
  }

  const handleConfirmAssignee = () => {
    // Gọi API khi click check
    onAssigneeChange(task, tempAssigneeValue ?? undefined)
    setIsEditingAssignee(false)
    setTempAssigneeValue(null)
  }

  const handleCancelAssignee = () => {
    // Reset về giá trị ban đầu và đóng edit mode
    setTempAssigneeValue(null)
    setIsEditingAssignee(false)
  }

  // Reset temp value khi mở edit mode
  useEffect(() => {
    if (isEditingAssignee) {
      setTempAssigneeValue(task.assignedUserId ?? null)
    }
  }, [isEditingAssignee, task.assignedUserId])

  // Đóng edit mode khi nhấn Escape
  useEffect(() => {
    if (!isEditingAssignee) return

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setTempAssigneeValue(null)
        setIsEditingAssignee(false)
      }
    }

    document.addEventListener("keydown", handleEscape)
    return () => {
      document.removeEventListener("keydown", handleEscape)
    }
  }, [isEditingAssignee])

  // Format scheduler metadata để hiển thị
  const schedulerInfo = task.schedulerMetadata && task.schedulerMetadata.length > 0
    ? task.schedulerMetadata.map((scheduler) => ({
      time: scheduler.time,
      targetStatusLabel: getStatusLabel(scheduler.targetStatusId),
      targetStatusId: scheduler.targetStatusId,
    }))
    : []

  const handleCopyPhone = async () => {
    if (!task.phone) return
    try {
      await navigator.clipboard.writeText(task.phone)
      setPhoneCopied(true)
      setTimeout(() => setPhoneCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy phone:", error)
    }
  }

  return (
    <tr
      className={clsx(
        "hover:bg-blue-50/30 transition-colors divide-x divide-line",
        "border-b border-line",
        index % 2 === 0 ? "bg-white" : "bg-slate-50/50",
      )}
    >
      <td className="px-2 py-2 border-b border-line text-center align-top">
        <div className="flex items-center justify-center gap-1 text-xs text-slate-500">
          <span>{index + 1}</span>
        </div>
      </td>
      <td className="px-2 py-2 border-b border-line text-center align-top">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggleSelect(task.id)}
          className="cursor-pointer"
        />
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {hasOrder || finalOrderCode ? (
          <div className="flex items-center gap-1.5">
            <span
              onClick={() => onOpenOrderModal(task)}
              className="text-xs text-slate-800 cursor-pointer hover:text-primary transition-colors"
            >
              {finalOrderCode || `#${orderNumber}`}
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onOpenOrderModal(task)}
              className="outline-none flex items-center justify-center text-slate-500 hover:text-primary transition-colors"
              title="Chỉnh sửa đơn hàng"
            >
              <MdEdit size={14} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpenOrderModal(task)}
            className="outline-none px-3 py-1 rounded-sm text-[0.725rem] font-semibold bg-primary text-white min-w-max w-full hover:text-primary-dark transition-colors"
          >
            Tạo đơn hàng
          </button>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            {(task.isOldCustomer || task.customerId) && (
              <FaHeart className="text-red-500 flex-shrink-0" size={14} title="Khách hàng cũ" />
            )}
            <div className="text-[0.85rem] text-slate-800 font-semibold truncate flex-1" title={task.customerName || undefined}>
              {task.customerName || "-"}
            </div>
            {onOpenCustomerLookup && (
              <button
                type="button"
                onClick={() => onOpenCustomerLookup(task)}
                className="flex items-center justify-center text-slate-500 hover:text-primary transition-colors p-0.5"
                title="Tra cứu khách hàng"
              >
                <MdSearch size={14} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyPhone}
              className="text-[0.75rem] text-blue-700 font-medium hover:text-blue-800 transition-colors flex items-center gap-1"
              title="Click để copy số điện thoại"
            >
              {task.phone || "-"}
              <MdContentCopy size={12} className={phoneCopied ? "text-green-600" : ""} />
            </button>
            {phoneCopied && (
              <span className="text-[0.7rem] text-green-600 font-medium animate-fade-in">Đã sao chép</span>
            )}
          </div>
        </div>
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {customerMessage ? (
          <textarea
            readOnly
            value={customerMessage}
            className="custom-scrollbar w-full text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 resize-none focus:outline-none"
            rows={2}
          />
        ) : (
          <span className="text-xs text-slate-400">Không có tin nhắn</span>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {isEditingAssignee ? (
          <div className="flex flex-col gap-1.5">
            <DefaultSelectDropdown
              options={groupUserOptions}
              value={assigneeValue}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.value}
              onChange={(opt) => handleAssigneeChange(opt?.value)}
              placeholder="Chọn người đảm nhận"
              searchable
              disabled={assigneeLoading || groupUserOptions.length === 0}
              buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto w-full"
              labelTextClassName="!text-[0.775rem]"
              dropdownClassName="!w-auto !min-w-[250px]"
              optionTextClassName="!text-[0.775rem]"
              labelClassName="!py-1.5 !px-2"
              usePortal={true}
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleConfirmAssignee()
                }}
                disabled={assigneeLoading || groupUserOptions.length === 0}
                className="flex items-center justify-center text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed p-1"
                title="Xác nhận"
              >
                <MdCheck size={18} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleCancelAssignee()
                }}
                disabled={assigneeLoading}
                className="flex items-center justify-center text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed p-1"
                title="Hủy"
              >
                <MdClose size={18} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <span
              onClick={(e) => {
                e.stopPropagation()
                if (!assigneeLoading && groupUserOptions.length > 0) {
                  setIsEditingAssignee(true)
                }
              }}
              className={clsx(
                "text-[0.775rem] text-slate-700",
                !assigneeLoading && groupUserOptions.length > 0
                  ? "cursor-pointer hover:text-primary transition-colors"
                  : "cursor-default"
              )}
              title={
                !assigneeLoading && groupUserOptions.length > 0
                  ? "Chỉnh sửa người đảm nhận"
                  : undefined
              }
            >
              {task.assignedUser?.fullName ||
                task.assignedUser?.username ||
                "Chưa có người đảm nhận"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setIsEditingAssignee(true)
              }}
              disabled={assigneeLoading || groupUserOptions.length === 0}
              className="flex items-center justify-center text-slate-500 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Chỉnh sửa người đảm nhận"
            >
              <MdEdit size={14} />
            </button>
          </div>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top relative">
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
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onOpenLogsModal(task.id)
          }}
          className="absolute top-1 right-1 flex items-center justify-center text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
          title="Xem lịch sử xử lý"
        >
          <MdSchedule size={14} />
        </button>
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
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
          usePortal={true}
        />
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {schedulerInfo.length > 0 ? (
          <div className="flex flex-col gap-1">
            {schedulerInfo.map((info, idx) => (
              <div
                key={idx}
                className="flex items-center gap-2 text-[0.7rem] text-slate-700 bg-blue-50 border border-blue-200 rounded px-2 py-1"
                title={`Chuyển sang "${info.targetStatusLabel}" lúc ${formatDate(info.time, "HH:mm dd/MM/yyyy")}`}
              >
                <div className="font-medium text-blue-900">
                  {formatDate(info.time, "HH:mm dd/MM")}
                </div>
                <MdChevronRight size={16} className="inline-flex text-blue-900" />
                <div className="text-blue-800 truncate">
                  {info.targetStatusLabel}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <NotesPreview task={task} onOpen={() => onOpenNotesModal(task.id)} />
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {shippingStatus ? (
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
            {shippingStatus}
          </span>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {task.order?.items && task.order.items.length > 0 ? (
          <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-[1fr_60px_130px] gap-0 text-[0.7rem] border border-slate-300 rounded">
              {/* Items */}
              {task.order.items.map((item, index) => {
                const itemsLength = task.order?.items?.length || 0
                const isLastRow = index === itemsLength - 1
                return (
                  <React.Fragment key={item.id}>
                    <div className={clsx(
                      "text-slate-800 truncate px-2 py-1.5 border-r border-b border-slate-300",
                      isLastRow && "border-b-0"
                    )} title={item.title}>
                      {item.title}
                    </div>
                    <div className={clsx(
                      "text-slate-700 text-center px-1 py-1.5 border-r border-b border-slate-300",
                      isLastRow && "border-b-0"
                    )}>
                      {item.quantity}
                    </div>
                    <div className={clsx(
                      "text-slate-800 font-semibold text-right px-2 py-1.5 border-b border-slate-300",
                      isLastRow && "border-b-0"
                    )}>
                      {new Intl.NumberFormat("vi-VN", {
                        style: "currency",
                        currency: "VND",
                      }).format(item.total)}
                    </div>
                  </React.Fragment>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-400 italic">Không có sản phẩm</div>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <SourceCell sourceType={task.sourceType} metadata={metadata} />
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
    </tr>
  )
}

