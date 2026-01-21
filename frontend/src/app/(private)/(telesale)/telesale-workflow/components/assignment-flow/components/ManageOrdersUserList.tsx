"use client"

import { useCallback, useMemo, useState } from "react"
import { FiLoader, FiSearch, FiX } from "react-icons/fi"
import type { User } from "@/features/user/types/user.type"
import { useAllUsersQuery } from "@/features/user/queries/user.queries"

type UserPermission = {
  userId: string
  canManageOrders?: boolean
}

type ManageOrdersUserListProps = {
  userPermissions: UserPermission[]
  onToggle: (userId: string) => void
  onSelectAll: (userIds: string[]) => void
  onDeselectAll: () => void
  disabled?: boolean
}

export default function ManageOrdersUserList({
  userPermissions,
  onToggle,
  onSelectAll,
  onDeselectAll,
  disabled,
}: ManageOrdersUserListProps) {
  const [search, setSearch] = useState("")
  
  // Load toàn bộ users
  const { data: allUsers, isLoading } = useAllUsersQuery({
    isActive: true,
  })

  // Tối ưu: Map userPermissions thành Set để lookup nhanh
  const selectedUserIdsSet = useMemo(() => {
    return new Set(
      userPermissions.filter((p) => p.canManageOrders === true).map((p) => p.userId)
    )
  }, [userPermissions])

  // Filter users theo search và chỉ lấy users đang active
  const filteredUsers = useMemo(() => {
    if (!allUsers) return []
    let filtered = allUsers.filter((user) => user.isActive)
    
    if (search.trim()) {
      const searchLower = search.toLowerCase()
      filtered = filtered.filter(
        (user) =>
          user.fullName?.toLowerCase().includes(searchLower) ||
          user.username?.toLowerCase().includes(searchLower),
      )
    }
    
    return filtered
  }, [allUsers, search])

  // Check xem tất cả filtered users đã được chọn chưa (tối ưu với Set)
  const allFilteredSelected = useMemo(() => {
    return filteredUsers.length > 0 && 
      filteredUsers.every((user) => selectedUserIdsSet.has(user.id))
  }, [filteredUsers, selectedUserIdsSet])

  const someFilteredSelected = useMemo(() => {
    return filteredUsers.length > 0 && 
      filteredUsers.some((user) => selectedUserIdsSet.has(user.id)) &&
      !allFilteredSelected
  }, [filteredUsers, selectedUserIdsSet, allFilteredSelected])

  // Tối ưu: Memoize selected users info
  const selectedUsers = useMemo(() => {
    if (!allUsers) return []
    return userPermissions
      .filter((p) => p.canManageOrders === true)
      .map((perm) => allUsers.find((u) => u.id === perm.userId))
      .filter((user): user is User => user !== undefined)
  }, [userPermissions, allUsers])

  const handleSelectAll = useCallback(() => {
    const allFilteredUserIds = filteredUsers.map((u) => u.id)
    // Thêm tất cả filtered users vào selected (không trùng lặp)
    const currentUserIds = new Set(selectedUserIdsSet)
    const newUserIds = Array.from(new Set([...Array.from(currentUserIds), ...allFilteredUserIds]))
    onSelectAll(newUserIds)
  }, [filteredUsers, selectedUserIdsSet, onSelectAll])

  return (
    <div className="space-y-2">
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          {filteredUsers.length > 0 && (
            <>
              {!allFilteredSelected && (
                <button
                  type="button"
                  onClick={handleSelectAll}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Chọn tất cả
                </button>
              )}
              {(allFilteredSelected || someFilteredSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  disabled={disabled}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Bỏ chọn tất cả
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm theo tên hoặc username..."
          disabled={disabled}
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed"
        />
      </div>

      {/* Danh sách users đã chọn */}
      {selectedUsers.length > 0 && (
        <div className="border border-primary/20 rounded p-2 space-y-1">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-primary">
              Đã chọn ({selectedUsers.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {selectedUsers.map((user) => (
              <div
                key={user.id}
                className="px-2 py-1 bg-primary text-white text-xs rounded flex items-center gap-1.5"
              >
                <span>
                  {user.fullName}
                  {user.username && ` (${user.username})`}
                </span>
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => onToggle(user.id)}
                    className="hover:bg-primary-dark rounded p-0.5 transition-colors"
                  >
                    <FiX size={12} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {isLoading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải danh sách nhân viên...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy nhân viên nào" : "Chưa có nhân viên nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {filteredUsers.map((user) => {
              const isSelected = selectedUserIdsSet.has(user.id)
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => onToggle(user.id)}
                  disabled={disabled}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed ${
                    isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                  }`}
                >
                  <div className="shrink-0 w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center">
                    <span className="text-xs font-semibold text-slate-600 uppercase">
                      {user.fullName?.charAt(0) || user.username?.charAt(0) || "?"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {user.fullName || user.username}
                    </p>
                    {user.username && user.fullName && (
                      <p className="text-xs text-slate-500 truncate">{user.username}</p>
                    )}
                  </div>
                  {isSelected && (
                    <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
