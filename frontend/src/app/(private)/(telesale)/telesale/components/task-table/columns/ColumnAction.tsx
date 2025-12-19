import React from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { TelesalesTask } from "@/features/telesales/types"
import type { ActivityByStatus } from "@/features/telesales/types/telesales-user-settings.type"

interface ColumnActionProps {
  task: TelesalesTask
  activityOptions: ActivityByStatus[]
  actionUpdating: boolean
  onActionChange: (task: TelesalesTask, activityId?: string | null) => void
  disabled?: boolean
}

function ColumnAction({
  task,
  activityOptions,
  actionUpdating,
  onActionChange,
  disabled = false,
}: ColumnActionProps) {
  const actionPlaceholder = task.action?.label || "Chọn hành động"

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      <DefaultSelectDropdown
        options={activityOptions}
        value={task.actionId ?? null}
        getLabel={(opt) => opt.action?.label ?? ""}
        getValue={(opt) => opt.id}
        onChange={(opt) => !disabled && onActionChange(task, opt?.id)}
        placeholder={activityOptions.length === 0 ? "Không có hành động" : actionPlaceholder}
        searchable={false}
        disabled={disabled || actionUpdating || activityOptions.length === 0}
        buttonClassName="!py-1 !px-2 !min-h-[28px] !h-auto"
        labelTextClassName="!text-[0.775rem]"
        dropdownClassName="!w-auto !min-w-[250px]"
        optionTextClassName="!text-[0.775rem]"
        labelClassName="!py-1.5 !px-2"
        usePortal={true}
      />
    </td>
  )
}

export default React.memo(ColumnAction)

