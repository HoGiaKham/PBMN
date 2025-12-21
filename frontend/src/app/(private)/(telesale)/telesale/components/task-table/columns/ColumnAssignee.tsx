import React, { useCallback, useEffect, useMemo, useState } from "react"
import { MdCheck, MdClose } from "react-icons/md"
import clsx from "clsx"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useTelesalesUserSettings } from "../../../contexts/TelesalesUserSettingsContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import type { TelesalesTask } from "@/features/telesales/types"

interface ColumnAssigneeProps {
  task: TelesalesTask
  assigneeLoading: boolean
  onAssigneeChange: (
    task: TelesalesTask,
    newUserId?: string | null,
    newGroupId?: string | null,
    newFlowId?: string | null,
  ) => void
  disabled?: boolean
}

function ColumnAssignee({
  task,
  assigneeLoading,
  onAssigneeChange,
  disabled = false,
}: ColumnAssigneeProps) {
  const { userSettings, getGroupsByFlowId } = useTelesalesUserSettings()
  const { currentUser } = useAuthStore()
  const [isEditingAssignee, setIsEditingAssignee] = useState(false)
  const [tempAssigneeValue, setTempAssigneeValue] = useState<string | null>(null)
  const [tempGroupValue, setTempGroupValue] = useState<string | null>(null)
  const [tempFlowValue, setTempFlowValue] = useState<string | null>(null)

  const taskGroupId = (task as any).groupUserId || null
  const taskFlowId = task.flowId || null

  const currentFlowId = isEditingAssignee
    ? tempFlowValue !== null
      ? tempFlowValue
      : taskFlowId
    : taskFlowId

  const flowOptions = useMemo(() => {
    if (!userSettings?.flows) return []
    return userSettings.flows.map((flow) => ({
      label: flow.flowName || `Flow ${flow.flowId}`,
      value: flow.flowId,
    }))
  }, [userSettings?.flows])

  const flowGroups = useMemo(() => {
    if (!currentFlowId) {
      return []
    }
    return getGroupsByFlowId(currentFlowId)
  }, [currentFlowId, getGroupsByFlowId])

  const canEditAssignee = useMemo(() => {
    if (!currentUser || disabled) {
      return false
    }
    return true
  }, [currentUser, disabled])

  const groupOptions = useMemo(() => {
    return flowGroups.map((group) => ({
      label: group.groupName || `Group ${group.groupId}`,
      value: group.groupId,
    }))
  }, [flowGroups])

  const selectedGroupId = isEditingAssignee
    ? tempGroupValue !== null
      ? tempGroupValue
      : taskGroupId
    : taskGroupId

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

  const currentGroupName = useMemo(() => {
    if (!taskGroupId) {
      return null
    }
    const group = flowGroups.find((g) => g.groupId === taskGroupId)
    return group?.groupName || null
  }, [taskGroupId, flowGroups])

  const assigneeValue = isEditingAssignee
    ? tempAssigneeValue !== null
      ? tempAssigneeValue
      : (task.assignedUserId ?? null)
    : (task.assignedUserId ?? null)

  const handleFlowChange = useCallback((newFlowId?: string | null) => {
    setTempFlowValue(newFlowId ?? null)
    setTempGroupValue(null)
    setTempAssigneeValue(null)
  }, [])

  const handleGroupChange = useCallback((newGroupId?: string | null) => {
    setTempGroupValue(newGroupId ?? null)
    setTempAssigneeValue(null)
  }, [])

  const handleAssigneeChange = useCallback((newUserId?: string | null) => {
    setTempAssigneeValue(newUserId ?? null)
  }, [])

  const handleConfirmAssignee = useCallback(() => {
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
  }, [task, tempAssigneeValue, tempGroupValue, tempFlowValue, onAssigneeChange])

  const handleCancelAssignee = useCallback(() => {
    setTempAssigneeValue(null)
    setTempGroupValue(null)
    setTempFlowValue(null)
    setIsEditingAssignee(false)
  }, [])

  useEffect(() => {
    if (isEditingAssignee) {
      setTempAssigneeValue(task.assignedUserId ?? null)
      setTempGroupValue(taskGroupId)
      setTempFlowValue(taskFlowId)
    }
  }, [isEditingAssignee, task.assignedUserId, taskGroupId, taskFlowId])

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

  // Nếu disabled, chỉ hiển thị text, không cho edit
  if (disabled) {
    return (
      <td className="px-2 py-2 border-b border-line align-top">
        <div className="flex flex-col gap-0.5">
          <div className="w-full inline-flex items-center justify-start rounded border border-line bg-gray-50 px-2 py-1 text-[0.775rem]">
            <span className="text-left text-slate-600 truncate">
              {task.assignedUser?.fullName ||
                task.assignedUser?.username ||
                "Chưa có người đảm nhận"}
            </span>
          </div>
          {currentGroupName && (
            <span className="text-[0.7rem] text-slate-500 italic">{currentGroupName}</span>
          )}
        </div>
      </td>
    )
  }

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {isEditingAssignee ? (
        <div className="flex flex-col gap-1.5">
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
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (!assigneeLoading && canEditAssignee) {
                setIsEditingAssignee(true)
              }
            }}
            disabled={assigneeLoading || !canEditAssignee}
            className={clsx(
              "w-full inline-flex items-center justify-start",
              "rounded border border-line bg-white px-2 py-1 text-[0.775rem]",
              "hover:bg-gray-50 transition-colors",
              "disabled:opacity-60 disabled:cursor-not-allowed",
              !assigneeLoading && canEditAssignee
                ? "cursor-pointer"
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
            <span className="text-left text-slate-700 truncate">
              {task.assignedUser?.fullName ||
                task.assignedUser?.username ||
                "Chưa có người đảm nhận"}
            </span>
          </button>
          {currentGroupName && (
            <span className="text-[0.7rem] text-slate-500 italic">{currentGroupName}</span>
          )}
        </div>
      )}
    </td>
  )
}

export default React.memo(ColumnAssignee)

