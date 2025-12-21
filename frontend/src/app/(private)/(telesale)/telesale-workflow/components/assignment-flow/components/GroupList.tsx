"use client"

import { useMemo } from "react"
import { FiLoader, FiSearch } from "react-icons/fi"
import type { UserGroup } from "@/features/user-group/types"
import { UserGroupType } from "@/features/user-group/types"
import { getGroupTypeLabel, getTypeColorClasses } from "../utils/group-utils"

type GroupListProps = {
  groups: UserGroup[]
  selectedGroupIds: string[]
  onToggle: (group: UserGroup) => void
  onSelectAll: () => void
  onDeselectAll: () => void
  search: string
  onSearchChange: (value: string) => void
  loading?: boolean
}

export default function GroupList({
  groups,
  selectedGroupIds,
  onToggle,
  onSelectAll,
  onDeselectAll,
  search,
  onSearchChange,
  loading,
}: GroupListProps) {
  // Sắp xếp groups theo group_type trước
  const sortedGroups = useMemo(() => {
    const groupTypeOrder = Object.values(UserGroupType)
    return [...groups].sort((a, b) => {
      const indexA = groupTypeOrder.indexOf(a.type)
      const indexB = groupTypeOrder.indexOf(b.type)
      // Nếu cùng type thì sắp xếp theo tên
      if (indexA === indexB) {
        return a.name.localeCompare(b.name)
      }
      return indexA - indexB
    })
  }, [groups])

  const allSelected = sortedGroups.length > 0 && selectedGroupIds.length === sortedGroups.length
  const someSelected = selectedGroupIds.length > 0 && selectedGroupIds.length < sortedGroups.length

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-slate-600">Nhóm tiếp nhận</label>
        <div className="flex items-center gap-1">
          {groups.length > 0 && (
            <>
              {!allSelected && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
                >
                  Chọn tất cả
                </button>
              )}
              {(allSelected || someSelected) && (
                <button
                  type="button"
                  onClick={onDeselectAll}
                  className="text-xs px-2 py-1 text-slate-600 hover:bg-slate-100 rounded border border-line transition-colors"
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
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Tìm theo tên hoặc loại nhóm..."
          className="w-full pl-9 pr-3 py-2 text-sm border border-line rounded focus:border-primary focus:outline-none"
        />
      </div>
      <div className="border border-line rounded max-h-[400px] overflow-y-auto custom-scrollbar">
        {loading ? (
          <div className="p-4 text-center text-sm text-slate-500">
            <FiLoader className="animate-spin mx-auto mb-2" />
            Đang tải...
          </div>
        ) : sortedGroups.length === 0 ? (
          <div className="p-4 text-center text-sm text-slate-500">
            {search ? "Không tìm thấy nhóm nào" : "Chưa có nhóm nào"}
          </div>
        ) : (
          <div className="divide-y divide-line">
            {sortedGroups.map((group, index) => {
              const isSelected = selectedGroupIds.includes(group.id)
              const typeColors = getTypeColorClasses(group.type)
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onToggle(group)}
                  className={`w-full p-3 text-left hover:bg-slate-50 transition-colors flex items-center gap-3 ${
                    isSelected ? "bg-primary/5 border-l-2 border-l-primary" : ""
                  }`}
                >
                  <div className="shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                    <span className="text-xs font-semibold text-slate-600">{index + 1}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-slate-900 truncate">{group.name}</p>
                      <span
                        className={`px-2 py-0.5 text-[0.75rem] font-semibold rounded-full whitespace-nowrap ${typeColors.bg}`}
                      >
                        {getGroupTypeLabel(group.type)}
                      </span>
                    </div>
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
