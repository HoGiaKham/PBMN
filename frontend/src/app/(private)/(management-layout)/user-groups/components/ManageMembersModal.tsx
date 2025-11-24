"use client"

import { useCallback, useState } from "react"
import {
  addMemberToGroup,
  removeMemberFromGroup,
  updateMemberRole,
} from "@/features/user-group/services/user-group-service"
import { UserGroup, UserGroupMember, UserGroupRole } from "@/features/user-group/types"
import { useGroupMembersQuery } from "@/hooks/queries/useGroupMembersQuery"
import { useUsersQuery } from "@/hooks/queries/useUsersQuery"
import { User } from "@/features/user/types"
import Button from "@/components/common/button/Button"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useQueryClient } from "@tanstack/react-query"
import { USER_GROUPS_KEY } from "@/lib/constants"
import { useMessageToastStore } from "@/context/stores/useMessageToastStore"
import { showToast } from "@/components/common/ToastMessage"
import {
  LuTrash2 as Trash2,
  LuUserPlus as UserPlus,
  LuPencilLine as PencilLine,
} from "react-icons/lu"
import SingleIconButton from "@/components/common/button/SingleIconButton"

type ManageMembersModalProps = {
  group: UserGroup
  onClose: () => void
  onSuccess: () => void
}

const ROLE_OPTIONS = [
  { value: UserGroupRole.LEAD, label: "Trưởng nhóm", color: "purple" },
  { value: UserGroupRole.MANAGER, label: "Quản lý", color: "blue" },
  { value: UserGroupRole.MEMBER, label: "Thành viên", color: "green" },
]

const getRoleColorClasses = (role: UserGroupRole) => {
  const option = ROLE_OPTIONS.find((opt) => opt.value === role)
  const color = option?.color || "gray"
  
  const colorMap: Record<string, { bg: string; text: string }> = {
    purple: { bg: "bg-purple-100", text: "text-purple-700" },
    blue: { bg: "bg-blue-100", text: "text-blue-700" },
    green: { bg: "bg-green-100", text: "text-green-700" },
    gray: { bg: "bg-gray-100", text: "text-gray-700" },
  }
  
  return colorMap[color] || colorMap.gray
}

export default function ManageMembersModal({
  group,
  onClose,
  onSuccess,
}: ManageMembersModalProps) {
  const queryClient = useQueryClient()
  const { setMessage } = useMessageToastStore()
  const { data: members, isLoading: isLoadingMembers, refetch: refetchMembers } = useGroupMembersQuery(group.id)
  const { data: usersData, isLoading: isLoadingUsers } = useUsersQuery({ page: 1, limit: 1000 })

  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [selectedRole, setSelectedRole] = useState<UserGroupRole>(UserGroupRole.MEMBER)
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null)
  const [editingRole, setEditingRole] = useState<UserGroupRole>(UserGroupRole.MEMBER)

  // Lấy danh sách user IDs đã có trong group
  const memberUserIds = new Set(members?.map((m) => m.userId) || [])

  // Lọc ra các users chưa có trong group
  const availableUsers = usersData?.data?.filter((user) => !memberUserIds.has(user.id)) || []

  const handleAddMember = useCallback(async () => {
    if (!selectedUser) {
      alert("Vui lòng chọn người dùng")
      return
    }

    try {
      await addMemberToGroup(group.id, {
        userId: selectedUser.id,
        role: selectedRole,
      })

      queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY, group.id, "members"] })
      refetchMembers()
      setSelectedUser(null)
      setSelectedRole(UserGroupRole.MEMBER)
      setMessage([
        {
          content: "Thêm thành viên thành công",
          type: "success",
        },
      ])
      onSuccess()
    } catch (error: any) {
      console.error("Add member failed:", error)
      setMessage([
        {
          content: error?.message || "Có lỗi xảy ra khi thêm thành viên",
          type: "error",
        },
      ])
    }
  }, [selectedUser, selectedRole, group.id, queryClient, refetchMembers, setMessage, onSuccess])

  const handleRemoveMember = useCallback(
    async (member: UserGroupMember) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa ${member.user?.fullName || member.userId} khỏi nhóm?`)) {
        return
      }

      try {
        await removeMemberFromGroup(group.id, member.userId)
        queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY, group.id, "members"] })
        refetchMembers()
        setMessage([
          {
            content: "Xóa thành viên thành công",
            type: "success",
          },
        ])
        onSuccess()
      } catch (error: any) {
        console.error("Remove member failed:", error)
        showToast({
          status: "failed",
          title: "Xóa thành viên thất bại",
          content: error?.message || "Có lỗi xảy ra khi xóa thành viên",
        })
      }
    },
    [group.id, queryClient, refetchMembers, setMessage, onSuccess],
  )

  const handleStartEditRole = useCallback((member: UserGroupMember) => {
    setEditingMemberId(member.id)
    setEditingRole(member.role)
  }, [])

  const handleCancelEdit = useCallback(() => {
    setEditingMemberId(null)
    setEditingRole(UserGroupRole.MEMBER)
  }, [])

  const handleSaveRole = useCallback(
    async (member: UserGroupMember) => {
      try {
        await updateMemberRole(group.id, member.userId, editingRole)
        queryClient.invalidateQueries({ queryKey: [USER_GROUPS_KEY, group.id, "members"] })
        refetchMembers()
        setEditingMemberId(null)
        setMessage([
          {
            content: "Cập nhật vai trò thành công",
            type: "success",
          },
        ])
        onSuccess()
      } catch (error: any) {
        console.error("Update role failed:", error)
        setMessage([
          {
            content: error?.message || "Có lỗi xảy ra khi cập nhật vai trò",
            type: "error",
          },
        ])
      }
    },
    [editingRole, group.id, queryClient, refetchMembers, setMessage, onSuccess],
  )

  const getRoleLabel = (role: UserGroupRole) => {
    const option = ROLE_OPTIONS.find((opt) => opt.value === role)
    return option?.label || role
  }

  return (
    <div className="w-[55vw] h-[80vh] bg-white rounded-md overflow-hidden flex flex-col">
      <div className="p-3 border-b border-line">
        <h3 className="text-[0.95rem] font-semibold">Thêm thành viên mới</h3>
        <div className="mt-3 flex gap-3 items-end">
          <div className="flex-1">
            <DefaultSelectDropdown
              label="Chọn người dùng"
              value={selectedUser?.id}
              onChange={(user: User | null) => setSelectedUser(user)}
              options={availableUsers}
              getLabel={(user) => `${user.fullName} (${user.username})`}
              getValue={(user) => user.id}
              placeholder="Chọn người dùng..."
              disabled={availableUsers.length === 0}
              allowClear
            />
          </div>
          <div className="w-[200px]">
            <SelectDropdown
              label="Vai trò"
              value={selectedRole}
              onChange={(v: UserGroupRole) => setSelectedRole(v)}
              options={ROLE_OPTIONS}
            />
          </div>
          <SingleIconButton
            onClick={handleAddMember}
            disabled={!selectedUser || isLoadingUsers}
            icon={<UserPlus size={18} />}
            title="Thêm thành viên"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
        <h3 className="text-[0.95rem] font-semibold mb-3">Danh sách thành viên ({members?.length || 0})</h3>

        {isLoadingMembers ? (
          <div className="text-center py-8 text-slate-500">Đang tải...</div>
        ) : members && members.length > 0 ? (
          <div className="space-y-2">
            {members.map((member, index) => (
              <div
                key={member.id}
                className="flex items-center justify-between py-2.5 pr-4 pl-5 border border-line rounded-lg hover:bg-gray-50 transition"
              >
                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 flex items-center gap-5">
                    <div className="text-slate-600 font-medium text-[0.8rem]">
                      {index + 1}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="font-medium text-[0.85rem]">
                        {member.user?.fullName || member.userId}
                      </div>
                      <div className="text-[0.75rem] text-slate-500">
                        {member.user?.username || member.userId}
                      </div>
                    </div>
                  </div>

                  {editingMemberId === member.id ? (
                    <div className="flex items-center gap-2">
                      <SelectDropdown
                        value={editingRole}
                        onChange={(v: UserGroupRole) => setEditingRole(v)}
                        options={ROLE_OPTIONS}
                        className="w-[180px]"
                      />
                      <Button
                        size="sm"
                        onClick={() => handleSaveRole(member)}
                        className="px-3"
                      >
                        Lưu
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={handleCancelEdit}
                        className="px-3"
                      >
                        Hủy
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-1 rounded text-[0.75rem] font-semibold ${getRoleColorClasses(member.role).bg} ${getRoleColorClasses(member.role).text}`}
                      >
                        {getRoleLabel(member.role)}
                      </span>
                      <button
                        onClick={() => handleStartEditRole(member)}
                        className="p-1.5 rounded hover:bg-gray-200 transition"
                        title="Chỉnh sửa vai trò"
                      >
                        <PencilLine size={14} className="text-slate-600" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handleRemoveMember(member)}
                  className="p-2 rounded hover:bg-red-100 transition ml-2"
                  title="Xóa thành viên"
                >
                  <Trash2 size={16} className="text-red-600" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-slate-500">Chưa có thành viên nào</div>
        )}
      </div>

      <div className="flex justify-end gap-3 border-t border-line p-4">
        <Button type="button" variant="secondary" className="px-6" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </div>
  )
}

