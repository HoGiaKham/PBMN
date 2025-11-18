"use client"

import { memo } from "react"
import {
  LuLink2 as Link2,
  LuUnlink as Unlink,
  LuCheck as Check,
  LuLoader as Loader,
} from "react-icons/lu"

type ConnectionActionButtonsProps = {
  onConnectAll: () => void
  onDisconnectAll: () => void
  onApplyChanges?: () => void
  onApplyRoleChanges?: () => void
  disabled?: boolean
  hasItems?: boolean
  pendingChangesCount?: number
  isApplying?: boolean
  rolePendingChangesCount?: number
  isApplyingRole?: boolean
}

const ConnectionActionButtons = memo(function ConnectionActionButtons({
  onConnectAll,
  onDisconnectAll,
  onApplyChanges,
  onApplyRoleChanges,
  disabled = false,
  hasItems = true,
  pendingChangesCount = 0,
  isApplying = false,
  rolePendingChangesCount = 0,
  isApplyingRole = false,
}: ConnectionActionButtonsProps) {
  return (
    <>
      <button
        type="button"
        onClick={onConnectAll}
        disabled={disabled || !hasItems}
        className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-emerald-500 to-teal-600 rounded shadow-sm hover:shadow hover:from-emerald-600 hover:to-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-emerald-500 disabled:hover:to-teal-600 transition-all duration-200"
      >
        <span className="flex items-center gap-1.5">
          <Link2
            className="w-4 h-4 transition-transform group-hover:rotate-12 disabled:group-hover:rotate-0"
            size={16}
          />
          Kết nối tất cả
        </span>
      </button>
      <button
        type="button"
        onClick={onDisconnectAll}
        disabled={disabled || !hasItems}
        className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-orange-500 to-red-600 rounded shadow-sm hover:shadow hover:from-orange-600 hover:to-red-700 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-orange-500 disabled:hover:to-red-600 transition-all duration-200"
      >
        <span className="flex items-center gap-1.5">
          <Unlink
            className="w-4 h-4 transition-transform group-hover:rotate-12 disabled:group-hover:rotate-0"
            size={16}
          />
          Ngắt kết nối tất cả
        </span>
      </button>
      {onApplyChanges && (
        <button
          type="button"
          onClick={onApplyChanges}
          disabled={disabled || pendingChangesCount === 0}
          className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-blue-700 to-indigo-800 rounded shadow-sm hover:shadow hover:from-blue-800 hover:to-indigo-900 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-blue-700 disabled:hover:to-indigo-800 transition-all duration-200"
        >
          <span className="flex items-center gap-1.5">
            {isApplying ? (
              <Loader className="w-4 h-4 animate-spin" size={16} />
            ) : (
              <Check
                className="w-4 h-4 transition-transform group-hover:rotate-12 disabled:group-hover:rotate-0"
                size={16}
              />
            )}
            {isApplying
              ? "Đang áp dụng..."
              : `Áp dụng thay đổi (${pendingChangesCount})`}
          </span>
        </button>
      )}
      {onApplyRoleChanges && (
        <button
          type="button"
          onClick={onApplyRoleChanges}
          disabled={disabled || rolePendingChangesCount === 0}
          className="group relative pl-3 pr-4 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-purple-600 to-indigo-700 rounded shadow-sm hover:shadow hover:from-purple-700 hover:to-indigo-800 focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-purple-600 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-sm disabled:hover:from-purple-600 disabled:hover:to-indigo-700 transition-all duration-200"
        >
          <span className="flex items-center gap-1.5">
            {isApplyingRole ? (
              <Loader className="w-4 h-4 animate-spin" size={16} />
            ) : (
              <Check
                className="w-4 h-4 transition-transform group-hover:rotate-12 disabled:group-hover:rotate-0"
                size={16}
              />
            )}
            {isApplyingRole
              ? "Đang áp dụng quyền..."
              : `Áp dụng thay đổi quyền${rolePendingChangesCount ? ` (${rolePendingChangesCount})` : ""}`}
          </span>
        </button>
      )}
    </>
  )
})

export default ConnectionActionButtons

