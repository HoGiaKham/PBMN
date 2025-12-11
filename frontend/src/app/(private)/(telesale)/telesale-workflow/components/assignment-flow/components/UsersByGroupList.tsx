"use client"

import { useState } from "react"
import { FiAlertTriangle } from "react-icons/fi"
import type { AssignmentFlowUserDto } from "@/features/telesales/types"
import { UserGroupRole, UserGroupType, type UserGroup } from "@/features/user-group/types"
import { getGroupTypeLabel, getTypeColorClasses } from "../utils/group-utils"
import UserButton from "./UserButton"

type UserResponsibility = {
  canReceiveTasks: boolean
  canManageTasks: boolean
  isEnabled?: boolean
}

type UsersByGroupListProps = {
  selectedGroupIds: string[]
  usersByGroup: Map<string, AssignmentFlowUserDto[]>
  groupOptions: UserGroup[]
  selectedUserIds: string[]
  userResponsibilities: Map<string, UserResponsibility>
  onToggleUser: (userId: string, isLeadOrManager: boolean) => void
  disabled?: boolean
  flowId?: string
  isEditMode: boolean
  onUpdateUserEnabled: (userId: string, enabled: boolean, canReceiveTasks?: boolean) => void
}

export default function UsersByGroupList({
  selectedGroupIds,
  usersByGroup,
  groupOptions,
  selectedUserIds,
  userResponsibilities,
  onToggleUser,
  disabled,
  flowId,
  isEditMode,
  onUpdateUserEnabled,
}: UsersByGroupListProps) {
  if (selectedGroupIds.length === 0) {
    return <p className="text-xs text-slate-500">Vui lòng chọn nhóm để xem danh sách thành viên.</p>
  }

  const handleSelectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    users.forEach((user) => {
      if (!selectedUserIds.includes(user.userId)) {
        const userGroup = user.groups?.find((g) => g.groupId === groupId)
        const role = userGroup?.role
        const isLeadOrManager = role === "lead" || role === "manager"
        onToggleUser(user.userId, isLeadOrManager)
      }
    })
  }

  const handleDeselectAllInGroup = (groupId: string) => {
    const users = usersByGroup.get(groupId) ?? []
    users.forEach((user) => {
      if (selectedUserIds.includes(user.userId)) {
        const userGroup = user.groups?.find((g) => g.groupId === groupId)
        const role = userGroup?.role
        const isLeadOrManager = role === "lead" || role === "manager"
        onToggleUser(user.userId, isLeadOrManager)
      }
    })
  }

  return (
    <div className="border-t border-line border-dashed">
      {selectedGroupIds.map((groupId) => {
        const group = groupOptions.find((g) => g.id === groupId)
        const users = usersByGroup.get(groupId) ?? []
        const typeColors = getTypeColorClasses(group?.type || UserGroupType.OTHER)

        if (users.length === 0) {
          return (
            <div
              key={groupId}
              className="p-3 py-6 border-b border-line border-dashed last:border-b-0 last:pb-0"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-xs rounded whitespace-nowrap ${typeColors.bg}`}
                  >
                    {getGroupTypeLabel(group?.type || UserGroupType.OTHER)}
                  </span>
                  <p className="text-xs font-semibold text-slate-700">{group?.name || "Nhóm"}</p>
                  <span className="text-xs text-slate-500">({users.length} thành viên)</span>
                </div>
              </div>
              <div className="rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 flex gap-2">
                <FiAlertTriangle className="mt-0.5 shrink-0" size={14} />
                <p>
                  Nhóm này không có thành viên nào. Vui lòng thêm thành viên vào nhóm trước khi sử
                  dụng.
                </p>
              </div>
            </div>
          )
        }

        const groupUserIds = users.map((u) => u.userId)
        const allSelected = groupUserIds.every((id) => selectedUserIds.includes(id))

        // Phân loại users theo role
        const leadOrManagerUsers = users.filter((user) => {
          const userGroup = user.groups?.find((g) => g.groupId === groupId)
          const role = userGroup?.role
          return role === UserGroupRole.LEAD || role === UserGroupRole.MANAGER
        })

        const memberUsers = users.filter((user) => {
          const userGroup = user.groups?.find((g) => g.groupId === groupId)
          const role = userGroup?.role
          return role !== UserGroupRole.LEAD && role !== UserGroupRole.MANAGER
        })

        return (
          <div
            key={groupId}
            className="p-3 py-6 border-b border-line border-dashed last:border-b-0 last:pb-0"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 text-xs rounded whitespace-nowrap ${typeColors.bg}`}>
                  {getGroupTypeLabel(group?.type || UserGroupType.OTHER)}
                </span>
                <p className="text-xs font-semibold text-slate-700">{group?.name || "Nhóm"}</p>
                <span className="text-xs text-slate-500">({users.length} thành viên)</span>
              </div>
              {!allSelected ? (
                <button
                  type="button"
                  onClick={() => handleSelectAllInGroup(groupId)}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Chọn tất cả
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDeselectAllInGroup(groupId)}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </div>
            <div className="space-y-3">
              {/* Lead và Manager */}
              {leadOrManagerUsers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      Trưởng nhóm & Quản lý
                    </span>
                    <div className="flex-1 h-px bg-line" />
                    <span className="text-xs text-slate-500">{leadOrManagerUsers.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {leadOrManagerUsers.map((user) => {
                      const userGroup = user.groups?.find((g) => g.groupId === groupId)
                      const role = userGroup?.role
                      const isLeadOrManager = role === UserGroupRole.LEAD || role === "manager"
                      const responsibilities = userResponsibilities.get(user.userId) || {
                        canReceiveTasks: false,
                        canManageTasks: false,
                        isEnabled: true,
                      }
                      return (
                        <UserButton
                          key={`${user.userId}-${groupId}`}
                          user={user}
                          groupId={groupId}
                          responsibilities={responsibilities}
                          isLeadOrManager={isLeadOrManager}
                          disabled={disabled}
                          flowId={flowId}
                          isEditMode={isEditMode}
                          onToggleUser={onToggleUser}
                          onUpdateUserEnabled={onUpdateUserEnabled}
                        />
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Member */}
              {memberUsers.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      Thành viên
                    </span>
                    <div className="flex-1 h-px bg-line" />
                    <span className="text-xs text-slate-500">{memberUsers.length}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {memberUsers.map((user) => {
                      const userGroup = user.groups?.find((g) => g.groupId === groupId)
                      const role = userGroup?.role
                      const isLeadOrManager = role === UserGroupRole.LEAD || role === "manager"
                      const responsibilities = userResponsibilities.get(user.userId) || {
                        canReceiveTasks: false,
                        canManageTasks: false,
                        isEnabled: true,
                      }
                      return (
                        <UserButton
                          key={`${user.userId}-${groupId}`}
                          user={user}
                          groupId={groupId}
                          responsibilities={responsibilities}
                          isLeadOrManager={isLeadOrManager}
                          disabled={disabled}
                          flowId={flowId}
                          isEditMode={isEditMode}
                          onToggleUser={onToggleUser}
                          onUpdateUserEnabled={onUpdateUserEnabled}
                        />
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
