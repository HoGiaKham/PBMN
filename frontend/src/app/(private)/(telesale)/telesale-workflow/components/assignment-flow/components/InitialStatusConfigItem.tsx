"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { UserGroupType } from "@/features/user-group/types"
import { getGroupTypeLabel, getTypeColorClasses } from "../utils/group-utils"

type InitialStatusConfigItemProps = {
  label: string
  placeholder: string
  statusId: string | null
  groupTypes: UserGroupType[]
  statusOptions: Array<{ id: string; label: string }>
  groupTypeOptions: UserGroupType[]
  onStatusChange: (statusId: string | null) => void
  onGroupTypesChange: (groupTypes: UserGroupType[]) => void
}

export default function InitialStatusConfigItem({
  label,
  placeholder,
  statusId,
  groupTypes,
  statusOptions,
  groupTypeOptions,
  onStatusChange,
  onGroupTypesChange,
}: InitialStatusConfigItemProps) {
  const handleToggleGroupType = (type: UserGroupType) => {
    const isSelected = groupTypes.includes(type)
    if (isSelected) {
      onGroupTypesChange(groupTypes.filter((t) => t !== type))
    } else {
      onGroupTypesChange([...groupTypes, type])
    }
  }

  return (
    <div className="space-y-2.5">
      <DefaultSelectDropdown
        label={label}
        placeholder={placeholder}
        value={statusId}
        options={statusOptions}
        onChange={(option) => onStatusChange(option ? option.id : null)}
        getLabel={(opt) => opt.label}
        getValue={(opt) => opt.id}
        searchable={true}
        closeAfterSelect={true}
        allowClear={true}
        usePortal={true}
      />
      {statusId && (
        <div className="space-y-2.5 pt-1">
          <label className="text-xs font-medium text-slate-600 block">
            Giới hạn theo loại nhóm (tùy chọn)
          </label>
          <div className="flex flex-wrap gap-1.5">
            {groupTypeOptions.map((type) => {
              const isSelected = groupTypes.includes(type)
              const typeColors = getTypeColorClasses(type)
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleToggleGroupType(type)}
                  className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors ${
                    isSelected
                      ? `${typeColors.bg} border-current`
                      : "border-line bg-white text-slate-700 hover:border-primary"
                  }`}
                >
                  {getGroupTypeLabel(type)}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
