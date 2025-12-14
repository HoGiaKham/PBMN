import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import { executeScheduledActionImmediately } from "@/features/telesales/services/telesales-task.service"
import type { TelesalesTask, TelesalesTaskMessageMetadata } from "@/features/telesales/types"
import type { ActivityByStatus } from "@/features/telesales/types/telesales-user-settings.type"
import { formatDate, formatViCurrency } from "@/lib/server"
import clsx from "clsx"
import React, { useEffect, useMemo, useState } from "react"
import { FiUserCheck } from "react-icons/fi"
import { HiOutlineDocumentDuplicate } from "react-icons/hi2"
import { LuSearch } from "react-icons/lu"
import { MdCheck, MdChevronRight, MdClose, MdContentCopy, MdEdit, MdSchedule } from "react-icons/md"
import { useTelesalesUserSettings } from "../../contexts/TelesalesUserSettingsContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import NotesPreview from "./NotesPreview"
import SourceCell from "./SourceCell"

interface TaskTableRowProps {
  task: TelesalesTask
  index: number
  isSelected: boolean
  onToggleSelect: (taskId: string) => void
  onOpenOrderModal: (task: TelesalesTask) => void
  onOpenNotesModal: (taskId: string) => void
  onOpenLogsModal: (taskId: string) => void
  onOpenCustomerLookup?: (task: TelesalesTask) => void
  onAssigneeChange: (
    task: TelesalesTask,
    newUserId?: string | null,
    newGroupId?: string | null,
    newFlowId?: string | null,
  ) => void
  onActionChange: (task: TelesalesTask, activityId?: string | null) => void
  onTaskUpdated?: (task: TelesalesTask) => void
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
  onOpenLogsModal,
  onOpenCustomerLookup,
  onAssigneeChange,
  onActionChange,
  onTaskUpdated,
  activityOptions,
  assigneeLoading,
  actionUpdating,
}: TaskTableRowProps) {
  const { userSettings, getGroupsByFlowId } = useTelesalesUserSettings()
  const { currentUser } = useAuthStore()
  const [isEditingAssignee, setIsEditingAssignee] = useState(false)
  const [tempAssigneeValue, setTempAssigneeValue] = useState<string | null>(null)
  const [tempGroupValue, setTempGroupValue] = useState<string | null>(null)
  const [tempFlowValue, setTempFlowValue] = useState<string | null>(null)
  const [phoneCopied, setPhoneCopied] = useState(false)
  const [executingSchedulerId, setExecutingSchedulerId] = useState<string | null>(null)
  const metadata = task.metadata as TelesalesTaskMessageMetadata | undefined
  const customerMessage = metadata?.text
  // Check orderId từ task entity (ưu tiên)
  const hasOrder = !!task.orderId && !!task.order
  const orderNumber = task.order?.orderNumber
  const orderCode = orderNumber ? `#${orderNumber}` : undefined

  const assigneeValue = isEditingAssignee
    ? tempAssigneeValue !== null
      ? tempAssigneeValue
      : (task.assignedUserId ?? null)
    : (task.assignedUserId ?? null)
  const actionPlaceholder = task.action?.label || "Chọn hành động"

  // Lấy groupId từ task.groupUserId (groupUserId cũng là groupId)
  const taskGroupId = (task as any).groupUserId || null
  const taskFlowId = task.flowId || null

  // Lấy flowId hiện tại (temp hoặc task flowId)
  const currentFlowId = isEditingAssignee
    ? tempFlowValue !== null
      ? tempFlowValue
      : taskFlowId
    : taskFlowId

  // Lấy danh sách flows từ userSettings
  const flowOptions = useMemo(() => {
    if (!userSettings?.flows) return []
    return userSettings.flows.map((flow) => ({
      label: flow.flowName || `Flow ${flow.flowId}`,
      value: flow.flowId,
    }))
  }, [userSettings?.flows])

  // Lấy tất cả groups trong flow
  const flowGroups = useMemo(() => {
    if (!currentFlowId) {
      return []
    }
    return getGroupsByFlowId(currentFlowId)
  }, [currentFlowId, getGroupsByFlowId])

  // Kiểm tra số lượng groups trong flow
  const canEditAssignee = useMemo(() => {
    if (!currentUser) {
      return false
    }
    // Cho phép chỉnh sửa trong mọi trường hợp (kể cả khi chưa có flowId)
    return true
  }, [currentUser])

  // Lấy group options
  const groupOptions = useMemo(() => {
    return flowGroups.map((group) => ({
      label: group.groupName || `Group ${group.groupId}`,
      value: group.groupId,
    }))
  }, [flowGroups])

  // Lấy group hiện tại đang chọn (temp hoặc task group)
  const selectedGroupId = isEditingAssignee
    ? tempGroupValue !== null
      ? tempGroupValue
      : taskGroupId
    : taskGroupId

  // Lấy users từ group đã chọn
  const groupUserOptions = useMemo(() => {
    if (!selectedGroupId) {
      return []
    }

    const group = flowGroups.find((g) => g.groupId === selectedGroupId)
    if (!group) {
      return []
    }

    return group.users.map((user) => ({
      label: user.fullName || user.username || "Không có tên",
      value: user.userId,
    }))
  }, [selectedGroupId, flowGroups])

  // Lấy tên group hiện tại của task
  const currentGroupName = useMemo(() => {
    if (!taskGroupId) {
      return null
    }
    const group = flowGroups.find((g) => g.groupId === taskGroupId)
    return group?.groupName || null
  }, [taskGroupId, flowGroups])

  // Lấy status label từ userSettings
  const getStatusLabel = (statusId: string): string => {
    if (!userSettings?.statuses) return statusId
    const status = userSettings.statuses.find((s) => s.id === statusId)
    return status?.label || statusId
  }

  const handleFlowChange = (newFlowId?: string | null) => {
    // Khi đổi flow, reset group và user về null
    setTempFlowValue(newFlowId ?? null)
    setTempGroupValue(null)
    setTempAssigneeValue(null)
  }

  const handleGroupChange = (newGroupId?: string | null) => {
    // Khi đổi group, reset user về null
    setTempGroupValue(newGroupId ?? null)
    setTempAssigneeValue(null)
  }

  const handleAssigneeChange = (newUserId?: string | null) => {
    // Chỉ cập nhật giá trị tạm thời, không gọi API ngay
    setTempAssigneeValue(newUserId ?? null)
  }

  const handleConfirmAssignee = () => {
    // Gọi API khi click check
    onAssigneeChange(
      task,
      tempAssigneeValue ?? undefined,
      tempGroupValue ?? undefined,
      tempFlowValue ?? undefined,
    )
    setIsEditingAssignee(false)
    setTempAssigneeValue(null)
    setTempGroupValue(null)
    setTempFlowValue(null)
  }

  const handleCancelAssignee = () => {
    // Reset về giá trị ban đầu và đóng edit mode
    setTempAssigneeValue(null)
    setTempGroupValue(null)
    setTempFlowValue(null)
    setIsEditingAssignee(false)
  }

  // Reset temp value khi mở edit mode
  useEffect(() => {
    if (isEditingAssignee) {
      setTempAssigneeValue(task.assignedUserId ?? null)
      setTempGroupValue(taskGroupId)
      setTempFlowValue(taskFlowId)
    }
  }, [isEditingAssignee, task.assignedUserId, taskGroupId, taskFlowId])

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
  const schedulerInfo =
    task.schedulerMetadata && task.schedulerMetadata.length > 0
      ? task.schedulerMetadata.map((scheduler) => ({
          jobId: scheduler.jobId,
          time: scheduler.time,
          targetStatusLabel: getStatusLabel(scheduler.targetStatusId),
          targetStatusId: scheduler.targetStatusId,
        }))
      : []

  const handleExecuteScheduledAction = async (jobId: string) => {
    if (executingSchedulerId) return // Đang xử lý một action khác

    try {
      setExecutingSchedulerId(jobId)
      const updatedTask = await executeScheduledActionImmediately(task.id, jobId)
      // Cập nhật task trong parent component
      onTaskUpdated?.(updatedTask)
      showToast({
        type: "SUCCESS",
        status: "success",
        title: "Đã thực thi scheduled action",
        content: "Đã thực thi scheduled action thành công",
      })
    } catch {
      showToast({
        type: "ERROR",
        status: "failed",
        title: "Không thể thực thi scheduled action",
        content: "Vui lòng thử lại sau",
      })
    } finally {
      setExecutingSchedulerId(null)
    }
  }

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
          tabIndex={-1}
          checked={isSelected}
          onChange={() => onToggleSelect(task.id)}
          className="cursor-pointer outline-none"
        />
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        {hasOrder || orderCode ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpenOrderModal(task)}
            className="outline-none text-[0.8rem] text-slate-800 flex items-center justify-center min-w-max w-full hover:text-primary transition-colors"
            title="Chỉnh sửa đơn hàng"
          >
            {orderCode}
          </button>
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
      {/* Khách hàng */}
      <td className="px-2 py-2 border-b border-line align-top relative">
        {((task.isOldCustomer && task.customerId) ||
          task.metadata?.duplicatePhoneSameChannel ||
          task.metadata?.duplicatePhoneDifferentChannel) && (
          <div className="flex absolute bottom-1 right-1 gap-1 z-10">
            {task.isOldCustomer && task.customerId && (
              <p
                className="outline-none flex items-center justify-center text-red-800 transition-colors p-0.5"
                title="Khách hàng cũ"
              >
                <FiUserCheck size={15} />
              </p>
            )}

            {task.metadata?.duplicatePhoneSameChannel && (
              <p
                className={clsx(
                  "outline-none flex items-center justify-center text-red-800 transition-colors p-0.5",
                )}
                title="Số điện thoại trùng với trang này"
              >
                <HiOutlineDocumentDuplicate size={15} />
              </p>
            )}

            {task.metadata?.duplicatePhoneDifferentChannel &&
              task.metadata?.duplicatePhoneSameFlow && (
                <p
                  className={clsx(
                    "outline-none flex items-center justify-center transition-colors p-0.5 text-blue-800",
                  )}
                  title="Số điện thoại trùng với trang khác trong cùng nguồn"
                >
                  <HiOutlineDocumentDuplicate size={15} />
                </p>
              )}
          </div>
        )}

        {onOpenCustomerLookup && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onOpenCustomerLookup(task)}
            className="outline-none absolute top-1 right-1 flex items-center justify-center text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
            title="Tra cứu khách hàng"
          >
            <LuSearch size={14} />
          </button>
        )}
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <div
              className="text-[0.85rem] text-slate-800 font-semibold truncate flex-1"
              title={task.customerName || undefined}
            >
              {task.customerName || "-"}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyPhone}
              className="text-[0.75rem] text-blue-700 font-semibold hover:text-blue-800 transition-colors flex items-center gap-1"
              title="Click để copy số điện thoại"
            >
              {task.phone || "-"}
              <MdContentCopy size={13} className={phoneCopied ? "text-green-800" : ""} />
            </button>
            {phoneCopied && (
              <span className="text-[0.7rem] text-green-800 font-semibold animate-fade-in">
                Đã sao chép
              </span>
            )}
          </div>
        </div>
      </td>
      {/* Tin nhắn */}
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
      {/* Người đảm nhận */}
      <td className="px-2 py-2 border-b border-line align-top">
        {isEditingAssignee ? (
          <div className="flex flex-col gap-1.5">
            {/* Chọn flow trước (nếu chưa có flowId) */}
            {!taskFlowId && canEditAssignee && flowOptions.length > 0 && (
              <DefaultSelectDropdown
                options={flowOptions}
                value={currentFlowId}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handleFlowChange(opt?.value)}
                placeholder="Chọn nguồn"
                searchable
                disabled={assigneeLoading}
                buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto w-full"
                labelTextClassName="!text-[0.775rem]"
                dropdownClassName="!w-auto !min-w-[250px]"
                optionTextClassName="!text-[0.775rem]"
                labelClassName="!py-1.5 !px-2"
                usePortal={true}
              />
            )}
            {/* Chọn group trước (chỉ hiển thị khi đã có flowId) */}
            {currentFlowId && canEditAssignee && groupOptions.length > 0 && (
              <DefaultSelectDropdown
                options={groupOptions}
                value={selectedGroupId}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handleGroupChange(opt?.value)}
                placeholder="Chọn nhóm"
                searchable
                disabled={assigneeLoading}
                buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto w-full"
                labelTextClassName="!text-[0.775rem]"
                dropdownClassName="!w-auto !min-w-[250px]"
                optionTextClassName="!text-[0.775rem]"
                labelClassName="!py-1.5 !px-2"
                usePortal={true}
              />
            )}
            {/* Chọn user sau (chỉ hiển thị khi đã có flowId và groupId) */}
            {currentFlowId && (
              <DefaultSelectDropdown
                options={groupUserOptions}
                value={assigneeValue}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handleAssigneeChange(opt?.value)}
                placeholder="Chọn người đảm nhận"
                searchable
                disabled={
                  assigneeLoading ||
                  groupUserOptions.length === 0 ||
                  !selectedGroupId ||
                  !currentFlowId
                }
                buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto w-full"
                labelTextClassName="!text-[0.775rem]"
                dropdownClassName="!w-auto !min-w-[250px]"
                optionTextClassName="!text-[0.775rem]"
                labelClassName="!py-1.5 !px-2"
                usePortal={true}
              />
            )}
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleConfirmAssignee()
                }}
                disabled={
                  assigneeLoading ||
                  !currentFlowId ||
                  (!!currentFlowId && (groupUserOptions.length === 0 || !selectedGroupId))
                }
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
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  if (!assigneeLoading && canEditAssignee) {
                    setIsEditingAssignee(true)
                  }
                }}
                className={clsx(
                  "text-[0.775rem] text-slate-700",
                  !assigneeLoading && canEditAssignee
                    ? "cursor-pointer hover:text-primary transition-colors"
                    : "cursor-default",
                )}
                title={
                  !assigneeLoading && canEditAssignee
                    ? "Chỉnh sửa người đảm nhận"
                    : canEditAssignee === false
                      ? "Flow này chỉ có 1 nhóm, không thể chỉnh sửa"
                      : undefined
                }
              >
                {task.assignedUser?.fullName ||
                  task.assignedUser?.username ||
                  "Chưa có người đảm nhận"}
              </span>
              {canEditAssignee && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsEditingAssignee(true)
                  }}
                  disabled={assigneeLoading}
                  className="flex items-center justify-center text-slate-500 hover:text-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Chỉnh sửa người đảm nhận"
                >
                  <MdEdit size={14} />
                </button>
              )}
            </div>
            {currentGroupName && (
              <span className="text-[0.7rem] text-slate-500 italic">{currentGroupName}</span>
            )}
          </div>
        )}
      </td>
      {/* Trạng thái */}
      <td className="px-2 py-2 border-b border-line align-top relative">
        <div className="flex flex-col gap-1">
          <span
            className={clsx(
              "font-semibold text-[0.825rem]",
              task.isPendingInteraction ? "text-red-700" : "text-slate-700",
            )}
          >
            {task.status?.label || "-"}
          </span>
          {task.isPendingInteraction && (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-red-700">
              * Chưa tương tác
            </span>
          )}
          {task.isComplete && (
            <span className="inline-flex items-center gap-1 text-[0.7rem] font-semibold text-emerald-700">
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
          className="outline-none absolute top-1 right-1 flex items-center justify-center text-gray-400 hover:text-primary transition-colors p-0.5 z-10"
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
          placeholder={activityOptions.length === 0 ? "Không có hành động" : actionPlaceholder}
          searchable={false}
          disabled={actionUpdating || activityOptions.length === 0}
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
            {schedulerInfo.map((info, idx) => {
              const isExecuting = executingSchedulerId === info.jobId
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleExecuteScheduledAction(info.jobId)}
                  disabled={isExecuting}
                  className={clsx(
                    "flex items-center gap-2 text-[0.7rem] text-slate-700 bg-blue-50 border border-blue-200 rounded px-2 py-1",
                    "hover:bg-blue-100 hover:border-blue-300 transition-colors",
                    "disabled:opacity-50 disabled:cursor-not-allowed",
                    "cursor-pointer outline-none",
                  )}
                  title={`Click để thực thi ngay: Chuyển sang "${info.targetStatusLabel}" (Dự kiến: ${formatDate(info.time, "HH:mm dd/MM/yyyy")})`}
                >
                  <div className="font-medium text-blue-900 whitespace-nowrap">
                    {isExecuting ? "Đang xử lý..." : formatDate(info.time, "HH:mm dd/MM")}
                  </div>
                  <MdChevronRight size={16} className="inline-flex text-blue-900" />
                  <div className="text-blue-800 truncate">{info.targetStatusLabel}</div>
                </button>
              )
            })}
          </div>
        ) : (
          <span className="text-xs text-slate-400">-</span>
        )}
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <NotesPreview task={task} onOpen={() => onOpenNotesModal(task.id)} />
      </td>
      {/* Trạng thái đơn hàng */}
      <td className="px-2 py-2 border-b border-line align-top">
        {task.order?.orderStatus ? (
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
            {
              ORDER_STATUS_CONFIG[task.order?.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
                ?.label
            }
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
                    <div
                      className={clsx(
                        "text-slate-800 truncate px-2 py-1.5 border-r border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                      title={item.title}
                    >
                      {item.title}
                    </div>
                    <div
                      className={clsx(
                        "text-slate-700 text-center px-1 py-1.5 border-r border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                    >
                      {item.quantity}
                    </div>
                    <div
                      className={clsx(
                        "text-slate-800 font-semibold text-right px-2 py-1.5 border-b border-slate-300",
                        isLastRow && "border-b-0",
                      )}
                    >
                      {formatViCurrency(item.total ?? 0)}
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
        <SourceCell sourceType={task.sourceType} metadata={metadata} flow={task.flow} />
      </td>
      {/* Nhân viên quảng cáo */}
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="text-[0.775rem] text-slate-700">
          {task.adsUser?.fullName || task.adsUser?.username || "-"}
        </div>
      </td>
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.createdAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
      <td className="px-2 py-2 border-b border-r border-line align-top">
        <div className="text-[0.75rem] text-slate-700 tracking-tight">
          {formatDate(task.updatedAt, "HH:mm dd/MM/yyyy")}
        </div>
      </td>
    </tr>
  )
}
