"use client"

import React, { useState, useCallback } from "react"
import SearchInput from "@/components/common/form/SearchInput"
import SelectDropdown from "@/components/common/form/dropdown/SelectDropdown"
import { TelesalesTaskStatus } from "@/features/telesales/types"
import { User } from "@/features/user/types"
import { TelesalesTaskSourceType } from "@/lib/shared/enums"
import { LuChevronDown, LuChevronUp, LuFilter } from "react-icons/lu"
import clsx from "clsx"

export interface AdvancedSearchFilters {
  phone?: string
  customerName?: string
  statusId?: string
  userId?: string
  adsUserId?: string
  sourceType?: TelesalesTaskSourceType
  search?: string // General search
}

interface AdvancedSearchProps {
  filters: AdvancedSearchFilters
  onFiltersChange: (filters: AdvancedSearchFilters) => void
  statuses?: TelesalesTaskStatus[]
  users?: User[]
  loading?: boolean
}

const SOURCE_TYPE_OPTIONS = [
  { label: "Facebook Ads", value: TelesalesTaskSourceType.FACEBOOK_ADS },
  { label: "Facebook Post", value: TelesalesTaskSourceType.FACEBOOK_POST },
  { label: "Ladi Page", value: TelesalesTaskSourceType.LADI_PAGE },
]

export default function AdvancedSearch({
  filters,
  onFiltersChange,
  statuses = [],
  users = [],
}: AdvancedSearchProps) {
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
    filters.userId ||
    filters.adsUserId ||
    filters.sourceType ||
    filters.search
  )

  const statusOptions = statuses.map((s) => ({
    label: s.label,
    value: s.id,
  }))

  const userOptions = users.map((u) => ({
    label: u.fullName || u.username || "",
    value: u.id,
  }))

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
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={clsx(
            "px-3 py-2 rounded-md border border-line flex items-center gap-2",
            "hover:bg-gray-50 transition-colors text-sm font-medium",
            isExpanded && "bg-blue-50 border-blue-200 text-blue-700"
          )}
        >
          <LuFilter size={16} />
          <span>Bộ lọc</span>
          {isExpanded ? <LuChevronUp size={16} /> : <LuChevronDown size={16} />}
        </button>
        {hasActiveFilters && (
          <button
            onClick={handleClearFilters}
            className="px-3 py-2 rounded-md border border-line hover:bg-gray-50 transition-colors text-sm text-gray-600"
          >
            Xóa bộ lọc
          </button>
        )}
      </div>

      {/* Advanced Filters */}
      {isExpanded && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-line">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Số điện thoại
            </label>
            <SearchInput
              placeholder="Nhập số điện thoại..."
              defaultValue={filters.phone || ""}
              onChange={(value) => handleFilterChange("phone", value)}
              className="w-full"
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
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Trạng thái
            </label>
            <SelectDropdown<string>
              options={statusOptions}
              value={filters.statusId || null}
              onChange={(value) => handleFilterChange("statusId", value)}
              placeholder="Chọn trạng thái"
              buttonClassName="!py-1.5 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Người đảm nhận
            </label>
            <SelectDropdown<string>
              options={userOptions}
              value={filters.userId || null}
              onChange={(value) => handleFilterChange("userId", value)}
              placeholder="Chọn người đảm nhận"
              buttonClassName="!py-1.5 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nhân viên Ads
            </label>
            <SelectDropdown<string>
              options={userOptions}
              value={filters.adsUserId || null}
              onChange={(value) => handleFilterChange("adsUserId", value)}
              placeholder="Chọn nhân viên Ads"
              buttonClassName="!py-1.5 !text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Nguồn dữ liệu
            </label>
            <SelectDropdown<TelesalesTaskSourceType>
              options={SOURCE_TYPE_OPTIONS}
              value={filters.sourceType || null}
              onChange={(value) => handleFilterChange("sourceType", value)}
              placeholder="Chọn nguồn dữ liệu"
              buttonClassName="!py-1.5 !text-sm"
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
          {filters.userId && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Người đảm nhận: {users.find((u) => u.id === filters.userId)?.fullName || users.find((u) => u.id === filters.userId)?.username}
            </span>
          )}
          {filters.adsUserId && (
            <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-700">
              Nhân viên Ads: {users.find((u) => u.id === filters.adsUserId)?.fullName || users.find((u) => u.id === filters.adsUserId)?.username}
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

