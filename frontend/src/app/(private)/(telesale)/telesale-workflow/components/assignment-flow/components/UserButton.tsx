"use client"

import { useState } from "react"
import { FiAlertTriangle } from "react-icons/fi"
import { AssignmentFlowUserDto } from "@/features/telesales/types"
import { UserGroupRole } from "@/features/user-group/types"
import { updateFlowUserAssignment } from "@/features/telesales/services/telesales-flow-assignment.service"
import { showToast } from "@/components/common/ToastMessage"

type UserResponsibility = {
  canReceiveTasks: boolean
  canManageTasks: boolean
  isEnabled?: boolean
}

type UserButtonProps = {
  user: AssignmentFlowUserDto
  groupId: string
  responsibilities: UserResponsibility
  isLeadOrManager: boolean
  disabled?: boolean
  flowId?: string
  isEditMode: boolean
  onToggleUser: (userId: string, isLeadOrManager: boolean) => void
  onUpdateUserEnabled: (userId: string, enabled: boolean, canReceiveTasks?: boolean) => void
}

export default function UserButton({
  user,
  groupId,
  responsibilities,
  isLeadOrManager,
  disabled,
  flowId,
  isEditMode,
  onToggleUser,
  onUpdateUserEnabled,
}: UserButtonProps) {
  const [isHovered, setIsHovered] = useState(false)
  const userGroup = user.groups?.find((g) => g.groupId === groupId)
  const role = userGroup?.role

  const isEnabled = responsibilities.isEnabled ?? true
  const showInfoIcon = !isEnabled && (responsibilities.canManageTasks || responsibilities.canReceiveTasks)

  // Xác định trạng thái và màu sắc
  let buttonClasses = ""
  if (responsibilities.canManageTasks) {
    if (responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
      buttonClasses = "border-green-700 bg-green-700 text-white"
    } else if (!responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
      buttonClasses = "border-amber-700 bg-amber-700 text-white"
    } else {
      buttonClasses = "border-line bg-slate-100 text-slate-600"
    }
  } else {
    if (responsibilities.canReceiveTasks) {
      buttonClasses = showInfoIcon
        ? "border-slate-400 bg-slate-300 text-slate-800"
        : "border-primary bg-primary text-white"
    } else {
      buttonClasses = "border-line bg-slate-100 text-slate-600"
    }
  }

  const getRoleLabel = () => {
    if (role === "lead") return "Trưởng nhóm"
    if (role === "manager") return "Quản lý"
    return "Thành viên"
  }

  const getPermissionText = () => {
    if (isLeadOrManager) {
      if (responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
        return "• Có thể nhận task\n• Có thể quản lý task"
      } else if (!responsibilities.canReceiveTasks && responsibilities.canManageTasks) {
        return "• Không nhận task\n• Có thể quản lý task"
      } else {
        return "• Không tham gia flow"
      }
    } else {
      if (responsibilities.canReceiveTasks) {
        return "• Có thể nhận task"
      } else {
        return "• Không tham gia flow"
      }
    }
  }

  const userKey = `${user.userId}-${groupId}`

  const handleUpdateEnabled = async (newEnabled: boolean) => {
    if (!flowId || !isEditMode) return
    try {
      await updateFlowUserAssignment(
        flowId,
        user.userId,
        newEnabled,
        responsibilities.canReceiveTasks,
      )
      onUpdateUserEnabled(user.userId, newEnabled)
      showToast({
        title: "Thành công",
        content: `Đã ${newEnabled ? "kích hoạt" : "vô hiệu hóa"} user thành công`,
        type: "SUCCESS",
        status: "success",
      })
    } catch (error: any) {
      showToast({
        title: "Lỗi",
        content: error?.message ?? "Không thể cập nhật. Vui lòng thử lại sau",
        type: "ERROR",
        status: "failed",
      })
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onToggleUser(user.userId, isLeadOrManager)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`px-2 py-[5px] rounded border text-[0.775rem] font-medium transition-colors flex items-center gap-1.5 ${buttonClasses} ${
          disabled ? "opacity-60 cursor-not-allowed" : ""
        }`}
      >
        {showInfoIcon && (
          <FiAlertTriangle className="text-amber-600 shrink-0" size={14} />
        )}
        <span>
          {user.fullName} - {user.username}
        </span>
      </button>
      {isHovered && (
        <div className="absolute top-full left-0 mt-1 z-50 px-3 py-2 bg-slate-800 text-white text-xs rounded-md shadow-xl whitespace-pre-line min-w-[220px] border border-slate-700">
          <div className="absolute -top-1 left-4 w-2 h-2 bg-slate-800 border-l border-t border-slate-700 rotate-45"></div>
          <div className="font-semibold mb-1.5 text-sm">{user.fullName}</div>
          <div className="text-slate-400 text-[0.7rem] mb-1.5">{getRoleLabel()}</div>
          <div className="text-slate-200 leading-relaxed mb-2">{getPermissionText()}</div>
          {showInfoIcon && (
            <div className="pt-2 border-t border-slate-600">
              <div className="text-amber-300 text-[0.7rem] mb-2">
                Nhân viên đã bị vô hiệu hóa ở màn hình khác
              </div>
              {isEditMode && flowId && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    handleUpdateEnabled(true)
                  }}
                  className="w-full px-2 py-1 text-[0.7rem] bg-green-600 hover:bg-green-700 rounded text-white transition-colors"
                >
                  Kích hoạt lại user
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

