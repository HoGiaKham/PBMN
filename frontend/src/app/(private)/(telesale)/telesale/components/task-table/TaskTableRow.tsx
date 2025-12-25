import type { TelesalesTask } from "@/features/telesales/types"
import type { ActivityByStatus } from "@/features/telesales/types/telesales-user-settings.type"
import { UserGroupType } from "@/features/user-group/types"
import clsx from "clsx"
import React, { useMemo } from "react"
import { useTelesalesUserSettings } from "../../contexts/TelesalesUserSettingsContext"
import ColumnAction from "./columns/ColumnAction"
import ColumnAdsUser from "./columns/ColumnAdsUser"
import ColumnAssignee from "./columns/ColumnAssignee"
import ColumnCheckbox from "./columns/ColumnCheckbox"
import ColumnCustomer from "./columns/ColumnCustomer"
import ColumnIndex from "./columns/ColumnIndex"
import ColumnMessage from "./columns/ColumnMessage"
import ColumnNotes from "./columns/ColumnNotes"
import ColumnOrder from "./columns/ColumnOrder"
import ColumnOrderItems from "./columns/ColumnOrderItems"
import ColumnScheduler from "./columns/ColumnScheduler"
import ColumnSourceAndCreatedAt from "./columns/ColumnSourceAndCreatedAt"
import ColumnStatus from "./columns/ColumnStatus"
import ColumnUpdatedAt from "./columns/ColumnUpdatedAt"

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
  onSaveCustomerInfo?: (
    taskId: string,
    updates: { customerName?: string; phone?: string },
    onSuccess?: () => void,
  ) => Promise<void>
  customerInfoSaving?: boolean
  onExecuteScheduledAction?: (taskId: string, jobId: string) => Promise<void>
  onRescheduleScheduledAction?: (taskId: string, jobId: string, delayMs: number) => Promise<void>
  executingSchedulerId?: string | null
  reschedulingSchedulerId?: string | null
  activityOptions: ActivityByStatus[]
  assigneeLoading: boolean
  actionUpdating: boolean
}

function TaskTableRow({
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
  onSaveCustomerInfo,
  customerInfoSaving = false,
  onExecuteScheduledAction,
  onRescheduleScheduledAction,
  executingSchedulerId = null,
  reschedulingSchedulerId = null,
  activityOptions,
  assigneeLoading,
  actionUpdating,
}: TaskTableRowProps) {
  const { userSettings } = useTelesalesUserSettings()

  // Kiểm tra xem user chỉ có flow với group type là digital_marketing không
  const isOnlyDigitalMarketing = useMemo(() => {
    if (!userSettings?.flows || userSettings.flows.length === 0) {
      return false
    }

    // Lấy tất cả groups từ tất cả flows
    const allGroups = userSettings.flows.flatMap((flow) => flow.groups || [])

    // Nếu không có group nào thì return false
    if (allGroups.length === 0) {
      return false
    }

    // Kiểm tra xem tất cả groups có phải là digital_marketing không
    return allGroups.every((group) => group.groupType === UserGroupType.DIGITAL_MARKETING)
  }, [userSettings])

  const isEditable = useMemo(() => {
    // Nếu task.isEditable = false thì không cho edit
    if (task.isEditable === false) {
      return false
    }

    // Nếu user chỉ có flow với group type là digital_marketing thì không cho edit
    if (isOnlyDigitalMarketing) {
      return false
    }

    return true
  }, [task.isEditable, isOnlyDigitalMarketing])

  return (
    <tr
      className={clsx(
        "hover:bg-blue-50/30 transition-colors divide-x divide-line",
        "border-b border-line",
        index % 2 === 0 ? "bg-white" : "bg-slate-100",
      )}
    >
      <ColumnIndex index={index} />
      <ColumnCheckbox
        isSelected={isSelected}
        onToggleSelect={() => onToggleSelect(task.id)}
        disabled={!isEditable}
      />
      <ColumnSourceAndCreatedAt
        sourceType={task.sourceType}
        providerName={(task.metadata as any)?.providerName}
        flowName={task.flow?.name}
        createdAt={task.createdAt}
      />
      <ColumnOrder task={task} onOpenOrderModal={onOpenOrderModal} disabled={!isEditable} />
      <ColumnCustomer
        task={task}
        onOpenCustomerLookup={onOpenCustomerLookup}
        onTaskUpdated={onTaskUpdated}
        onSaveCustomerInfo={onSaveCustomerInfo}
        isSaving={customerInfoSaving}
        disabled={!isEditable}
      />
      <ColumnMessage task={task} />
      <ColumnAssignee
        task={task}
        assigneeLoading={assigneeLoading}
        onAssigneeChange={onAssigneeChange}
        disabled={!isEditable}
      />
      <ColumnStatus
        task={task}
        onOpenLogsModal={onOpenLogsModal}
        onTaskUpdated={onTaskUpdated}
        disabled={!isEditable}
      />
      <ColumnAction
        task={task}
        activityOptions={activityOptions}
        actionUpdating={actionUpdating}
        onActionChange={onActionChange}
        disabled={!isEditable}
      />
      <ColumnNotes
        task={task}
        onOpenNotesModal={onOpenNotesModal}
        disabled={!isEditable}
      />
      <ColumnScheduler
        task={task}
        userSettings={userSettings}
        onTaskUpdated={onTaskUpdated}
        onExecuteScheduledAction={onExecuteScheduledAction}
        onRescheduleScheduledAction={onRescheduleScheduledAction}
        executingSchedulerId={executingSchedulerId}
        reschedulingSchedulerId={reschedulingSchedulerId}
        disabled={!isEditable}
      />
      <ColumnOrderItems items={task.order?.items} />
      <ColumnAdsUser fullName={task.adsUser?.fullName} username={task.adsUser?.username} />
      <ColumnUpdatedAt updatedAt={task.updatedAt} />
    </tr>
  )
}

export default React.memo(TaskTableRow)
