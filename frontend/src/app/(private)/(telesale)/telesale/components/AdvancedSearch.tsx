"use client"

import React, { useState, useCallback } from "react"
import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { TelesalesUserSettings, StatusInSettings } from "@/features/telesales/types"
import { TelesalesTaskSourceType } from "@/lib/shared/enums"
import { LuChevronDown, LuChevronUp, LuFilter, LuRotateCcw as RotateCcw } from "react-icons/lu"
import clsx from "clsx"

export interface AdvancedSearchFilters {
  phone?: string
  customerName?: string
  statusId?: string
  assignedUserId?: string
  adsUserId?: string
  sourceType?: TelesalesTaskSourceType
  search?: string // General search
}

interface AdvancedSearchProps {
  filters: AdvancedSearchFilters
  onFiltersChange: (filters: AdvancedSearchFilters) => void
  userSettings?: TelesalesUserSettings
  loading?: boolean
  onRefresh?: () => void
}

const SOURCE_TYPE_OPTIONS = [
  { label: "Facebook Ads", value: TelesalesTaskSourceType.FACEBOOK_ADS },
  { label: "Facebook Post", value: TelesalesTaskSourceType.FACEBOOK_POST },
  { label: "Ladi Page", value: TelesalesTaskSourceType.LADI_PAGE },
]

export default function AdvancedSearch({
  filters,
  onFiltersChange,
  userSettings,
  loading = false,
  onRefresh,
}: AdvancedSearchProps) {
  // Extract statuses from userSettings
  const statuses = userSettings?.statuses || []
  const [isExpanded, setIsExpanded] = useState(false)
  const [searchText, setSearchText] = useState(filters.search || "")

  const handleSearchChange = useCallback(
    (value: string) => {
      setSearchText(value)
      onFiltersChange({ ...filters, search: value || undefined })
    },
    [filters, onFiltersChange]
  )

  const handleFilterChange = useCallback(
    (key: keyof AdvancedSearchFilters, value: any) => {
      onFiltersChange({ ...filters, [key]: value || undefined })
    },
    [filters, onFiltersChange]
  )

  const handleClearFilters = useCallback(() => {
    const cleared: AdvancedSearchFilters = {}
    setSearchText("")
    onFiltersChange(cleared)
  }, [onFiltersChange])

  const hasActiveFilters = Boolean(
    filters.phone ||
    filters.customerName ||
    filters.statusId ||
    filters.assignedUserId ||
    filters.adsUserId ||
    filters.sourceType ||
    filters.search
  )

  const statusOptions = statuses.map((s) => ({
    label: s.label,
    value: s.id,
  }))

  // Lấy tất cả users từ tất cả flows trong userSettings
  const userOptions = React.useMemo(() => {
    if (!userSettings?.flows) {
      return []
    }

    const userMap = new Map<string, { label: string; value: string }>()
    
    userSettings.flows.forEach((flow) => {
      flow.groups.forEach((group) => {
        group.users.forEach((user) => {
          if (!userMap.has(user.userId)) {
            userMap.set(user.userId, {
              label: user.fullName || user.username || "Không có tên",
              value: user.userId,
            })
          }
        })
      })
    })

    return Array.from(userMap.values())
  }, [userSettings])

  // Helper để tìm user label từ userId
  const getUserLabel = React.useCallback(
    (userId: string) => {
      return userOptions.find((u) => u.value === userId)?.label || ""
    },
    [userOptions],
  )
  
  // Helper functions for DefaultSelectDropdown
  const getLabel = (opt: { label: string; value: any }) => opt.label
  const getValue = (opt: { label: string; value: any }) => opt.value

  return (
    <div className="bg-white border border-line rounded-lg p-3 space-y-3">
      {/* Basic Search */}
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <SearchInput
            placeholder="Tìm kiếm theo số điện thoại, tên khách hàng..."
            defaultValue={searchText}
            onChange={handleSearchChange}
            onSubmit={(value) => handleSearchChange(value)}
            debounceDelay={300}
            className="w-full"
          />
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            className="w-8 h-8 flex items-center justify-center rounded border border-line bg-white hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="Làm mới dữ liệu"
          >
            <RotateCcw size={16} className={loading ? "animate-spin text-gray-400" : "text-gray-600"} />
          </button>
        )}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={clsx(
            "h-8 px-2 rounded border flex items-center gap-1.5 transition-all",
            "text-[0.775rem] font-medium whitespace-nowrap",
            isExpanded
              ? "bg-black border-black text-white hover:bg-gray-800"
              : "bg-white border-line text-gray-700 hover:bg-gray-50"
          )}
        >
          <LuFilter size={14} />
          {isExpanded ? <LuChevronUp size={12} /> : <LuChevronDown size={12} />}
        </button>
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="h-8 px-2 rounded border border-line bg-white hover:bg-gray-50 transition-colors text-xs text-gray-600 whitespace-nowrap"
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Advanced Filters */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-line">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Số điện thoại
            </label>
            <SearchInput
              placeholder="Nhập số điện thoại..."
              defaultValue={filters.phone || ""}
              onChange={(value) => handleFilterChange("phone", value)}
              className="w-full !h-9 !max-h-9"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Tên khách hàng
            </label>
            <SearchInput
              placeholder="Nhập tên khách hàng..."
              defaultValue={filters.customerName || ""}
              onChange={(value) => handleFilterChange("customerName", value)}
              className="w-full !h-9 !max-h-9"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Trạng thái
            </label>
            <DefaultSelectDropdown<{ label: string; value: string }>
              options={statusOptions}
              value={statusOptions.find((o) => o.value === filters.statusId) || null}
              onChange={(opt) => handleFilterChange("statusId", opt ? opt.value : null)}
              getLabel={getLabel}
              getValue={getValue}
              placeholder="Chọn trạng thái"
              allowClear
              buttonClassName="h-9 !py-0 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Người đảm nhận
            </label>
            <DefaultSelectDropdown<{ label: string; value: string }>
              options={userOptions}
              value={userOptions.find((o) => o.value === filters.assignedUserId) || null}
              onChange={(opt) => handleFilterChange("assignedUserId", opt ? opt.value : null)}
              getLabel={getLabel}
              getValue={getValue}
              placeholder="Chọn người đảm nhận"
              allowClear
              buttonClassName="h-9 !py-0 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nhân viên Ads
            </label>
            <DefaultSelectDropdown<{ label: string; value: string }>
              options={userOptions}
              value={userOptions.find((o) => o.value === filters.adsUserId) || null}
              onChange={(opt) => handleFilterChange("adsUserId", opt ? opt.value : null)}
              getLabel={getLabel}
              getValue={getValue}
              placeholder="Chọn nhân viên Ads"
              allowClear
              buttonClassName="h-9 !py-0 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nguồn dữ liệu
            </label>
            <DefaultSelectDropdown<{ label: string; value: TelesalesTaskSourceType }>
              options={SOURCE_TYPE_OPTIONS}
              value={SOURCE_TYPE_OPTIONS.find((o) => o.value === filters.sourceType) || null}
              onChange={(opt) => handleFilterChange("sourceType", opt ? opt.value : null)}
              getLabel={getLabel}
              getValue={getValue}
              placeholder="Chọn nguồn dữ liệu"
              allowClear
              buttonClassName="h-9 !py-0 !text-sm"
            />
          </div>
        </div>
      )}

      {/* Active Filters Badges */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-line">
          {filters.phone && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              SĐT: {filters.phone}
            </span>
          )}
          {filters.customerName && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Khách hàng: {filters.customerName}
            </span>
          )}
          {filters.statusId && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Trạng thái: {statuses.find((s) => s.id === filters.statusId)?.label}
            </span>
          )}
          {filters.assignedUserId && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Người đảm nhận: {getUserLabel(filters.assignedUserId)}
            </span>
          )}
          {filters.adsUserId && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Nhân viên Ads: {getUserLabel(filters.adsUserId)}
            </span>
          )}
          {filters.sourceType && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Nguồn: {SOURCE_TYPE_OPTIONS.find((o) => o.value === filters.sourceType)?.label}
            </span>
          )}
        </div>
      )}
    </div>
  )
}

