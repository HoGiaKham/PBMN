"use client"

import TimeFilter from "@/components/common/TimeFilter"
import { MiniPresence } from "@/components/common/animations/MiniPresence"
import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useTaskStatisticsQuery } from "@/features/telesales/queries"
import type { SearchTelesalesTaskDto, UserInGroup } from "@/features/telesales/types"
import clsx from "clsx"
import React, { useCallback, useEffect, useRef, useState } from "react"
import { LuFilter, LuSearch } from "react-icons/lu"

import type { TimePreset } from "@/components/common/TimeFilter.types"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import { ORDER_STATUS_CONFIG, OrderStatus } from "@/features/orders"
import { useAllUsersQuery } from "@/features/user"
import { formatLocalDateTime, startOfDay, startOfNextDay } from "@/lib/server/formatDate"
import { useTelesalesUserSettings } from "../../telesale/contexts/TelesalesUserSettingsContext"
import { useQuery } from "@tanstack/react-query"
import { getRoles } from "@/features/role/services/role-service"

interface MarketingHeaderSearchProps {
  filters: SearchTelesalesTaskDto
  onFiltersChange: (filters: SearchTelesalesTaskDto) => void
  onReloadData?: () => void // Reload data from page 1 without clearing filters
}

// Component để render header content
function HeaderSearchContent({
  filters,
  onFiltersChange,
  onReloadData,
}: MarketingHeaderSearchProps) {
  const { userSettings, getGroupsByFlowId } = useTelesalesUserSettings()
  const { data: statistics } = useTaskStatisticsQuery()
  
  // Lấy role "Digital Marketing" để filter users
  const { data: roles } = useQuery({
    queryKey: ["roles"],
    queryFn: () => getRoles(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
  
  const digitalMarketingRoleId = React.useMemo(() => {
    if (!roles) return undefined
    const role = roles.find((r) => r.name === "Digital Marketing")
    return role?.id
  }, [roles])
  
  const { data: users } = useAllUsersQuery({ 
    isActive: true,
    roleId: digitalMarketingRoleId,
  })
  
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [localSearchText, setLocalSearchText] = useState(filters.search || "")
  const dropdownRef = useRef<HTMLDivElement>(null)

  const handleFilterChange = useCallback(
    (key: keyof SearchTelesalesTaskDto, value: any) => {
      const newFilters: SearchTelesalesTaskDto = { ...filters }
      
      // Xử lý giá trị: nếu value là undefined/null/empty string thì xóa field, ngược lại set giá trị
      if (value === undefined || value === null || value === "") {
        delete newFilters[key]
      } else {
        ;(newFilters as any)[key] = value
      }

      // Clear groupId khi flowId thay đổi
      if (key === "flowId" && value !== filters.flowId) {
        delete newFilters.groupId
      }

      // Clear assignedUserId khi groupId thay đổi
      if (key === "groupId" && value && filters.assignedUserId) {
        delete newFilters.assignedUserId
      }

      onFiltersChange(newFilters)
    },
    [filters, onFiltersChange],
  )

  const handleClearFilters = useCallback(() => {
    setLocalSearchText("")
    onFiltersChange({
      page: 1,
      limit: 30,
      timePreset: "today",
      fromDate: formatLocalDateTime(startOfDay(new Date())),
      toDate: formatLocalDateTime(startOfNextDay(new Date())),
    })
  }, [onFiltersChange])

  // Lấy tất cả users từ tất cả flows trong userSettings
  const userOptions = React.useMemo(() => {
    if (!userSettings?.flows) {
      return []
    }

    const userMap = new Map<string, UserInGroup>()

    userSettings.flows.forEach((flow) => {
      flow.groups.forEach((group) => {
        group.users.forEach((user) => {
          if (!userMap.has(user.userId)) {
            userMap.set(user.userId, user)
          }
        })
      })
    })

    return Array.from(userMap.values())
  }, [userSettings])

  // Helper functions for DefaultSelectDropdown với UserInGroup
  const getUserLabel = (user: UserInGroup) => user.fullName || "Không có tên"
  const getUserValue = (user: UserInGroup) => user.userId

  // Lấy danh sách flows từ userSettings
  const flowOptions = React.useMemo(() => {
    if (!userSettings?.flows) {
      return []
    }
    return userSettings.flows.map((flow) => ({
      flowId: flow.flowId,
      flowName: flow.flowName,
    }))
  }, [userSettings])

  // Lấy danh sách tất cả groups (unique) từ tất cả flows
  const allGroupOptions = React.useMemo(() => {
    if (!userSettings?.flows) {
      return []
    }
    const groupMap = new Map<string, { groupId: string; groupName: string; flowId: string }>()

    userSettings.flows.forEach((flow) => {
      // Sử dụng getGroupsByFlowId từ context thay vì truy cập trực tiếp flow.groups
      const groups = getGroupsByFlowId(flow.flowId)
      groups.forEach((group) => {
        if (!groupMap.has(group.groupId)) {
          groupMap.set(group.groupId, {
            groupId: group.groupId,
            groupName: group.groupName,
            flowId: flow.flowId,
          })
        }
      })
    })

    return Array.from(groupMap.values())
  }, [userSettings, getGroupsByFlowId])

  // Lấy danh sách groups để hiển thị: nếu có chọn flow thì chỉ lấy groups thuộc flow đó
  const groupOptions = React.useMemo(() => {
    if (filters.flowId) {
      return allGroupOptions.filter((group) => group.flowId === filters.flowId)
    }
    return allGroupOptions
  }, [allGroupOptions, filters.flowId])

  // Lấy danh sách users để hiển thị: nếu có chọn group thì chỉ lấy users thuộc group đó
  const filteredUserOptions = React.useMemo(() => {
    if (!filters.groupId) {
      return userOptions
    }

    const selectedGroup = allGroupOptions.find((g) => g.groupId === filters.groupId)
    if (!selectedGroup) {
      return userOptions
    }

    const groups = getGroupsByFlowId(selectedGroup.flowId)
    const group = groups.find((g) => g.groupId === filters.groupId)
    if (!group) {
      return userOptions
    }

    return group.users
  }, [userOptions, filters.groupId, allGroupOptions, getGroupsByFlowId])

  // Helper functions for flow dropdown
  const getFlowLabel = (flow: { flowId: string; flowName: string }) => flow.flowName
  const getFlowValue = (flow: { flowId: string; flowName: string }) => flow.flowId

  // Helper functions for group dropdown
  const getGroupLabel = (group: { groupId: string; groupName: string; flowId?: string }) =>
    group.groupName
  const getGroupValue = (group: { groupId: string; groupName: string; flowId?: string }) =>
    group.groupId

  // Get selected values for dropdowns
  const selectedFlow = React.useMemo(() => {
    if (!filters.flowId) return null
    return flowOptions.find((f) => f.flowId === filters.flowId) || null
  }, [flowOptions, filters.flowId])

  const selectedGroup = React.useMemo(() => {
    if (!filters.groupId) return null
    return groupOptions.find((g) => g.groupId === filters.groupId) || null
  }, [groupOptions, filters.groupId])

  const selectedAssignedUser = React.useMemo(() => {
    if (!filters.assignedUserId) return null
    return filteredUserOptions.find((u) => u.userId === filters.assignedUserId) || null
  }, [filteredUserOptions, filters.assignedUserId])

  const statusOptions = React.useMemo(() => {
    return Object.values(OrderStatus).map((status) => {
      const config = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]

      return {
        value: status,
        label: config.label,
      }
    })
  }, [])

  const selectedOrderStatus = React.useMemo(() => {
    if (!filters.orderStatus) return null
    return statusOptions.find((opt) => opt.value === filters.orderStatus) || null
  }, [statusOptions, filters.orderStatus])

  // Handle click outside to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false)
      }
    }
    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isDropdownOpen])

  // Sync local search text with filters
  useEffect(() => {
    setLocalSearchText(filters.search || "")
  }, [filters.search])

  const handleSearchSubmit = useCallback(() => {
    onFiltersChange({
      ...filters,
      search: localSearchText || undefined,
    })
  }, [filters, localSearchText, onFiltersChange])

  const handleStatusBadgeClick = useCallback(
    (statusId: string) => {
      const currentStatusIds = filters.statusIds || []
      const isSelected = currentStatusIds.includes(statusId)

      if (isSelected) {
        const newStatusIds = currentStatusIds.filter((id) => id !== statusId)
        onFiltersChange({
          ...filters,
          statusIds: newStatusIds.length > 0 ? newStatusIds : undefined,
        })
      } else {
        onFiltersChange({
          ...filters,
          statusIds: [...currentStatusIds, statusId],
        })
      }
    },
    [filters, onFiltersChange],
  )

  const handleTimeRangeChange = useCallback(
    (preset: TimePreset, from: Date | null, to: Date | null) => {
      onFiltersChange({
        ...filters,
        timePreset: preset,
        fromDate: from ? formatLocalDateTime(from) : undefined,
        toDate: to ? formatLocalDateTime(to) : undefined,
      })
    },
    [filters, onFiltersChange],
  )

  return (
    <div className="relative z-[51] w-full" ref={dropdownRef}>
      <div className="flex items-center gap-5 justify-between">
        <div className="flex-1 flex items-center gap-1.5">
          {/* Filter Button - Đặt ở đầu */}
          <button
            type="button"
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className={clsx(
              "h-[32px] leading-none px-2.5 rounded-sm border flex items-center gap-1.5 transition-all",
              "text-[0.775rem] font-semibold whitespace-nowrap",
              isDropdownOpen
                ? "bg-black border-black text-white hover:bg-gray-800"
                : "bg-white border-line text-gray-700 hover:bg-gray-50",
            )}
            title="Bộ lọc tìm kiếm"
          >
            <LuFilter size={14} />
          </button>

          {/* Main Search Input */}
          <div className="relative flex items-center border border-line rounded-sm pl-2 pr-2 h-[32px] bg-white transition-all duration-300 w-[400px]">
            <LuSearch
              className="w-4 h-4 mr-1.5 text-slate-500 shrink-0 cursor-pointer"
              onClick={onReloadData}
            />
            <input
              type="text"
              value={localSearchText}
              onChange={(e) => setLocalSearchText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  handleSearchSubmit()
                }
              }}
              placeholder="Tìm kiếm theo số điện thoại, tên khách hàng..."
              className="flex-1 border-none outline-none bg-transparent font-medium placeholder:font-semibold text-[0.775rem]"
            />
          </div>

          {/* Clear Filters Button */}
          <button
            onClick={handleClearFilters}
            className="px-3 py-1.5 rounded border border-line bg-white hover:bg-gray-50 transition-colors text-xs text-gray-600 whitespace-nowrap h-[32px]"
          >
            Xóa bộ lọc
          </button>
        </div>
        {/* Time Filter và Date Filter Type - Ngang hàng với các nút khác */}
        <div className="flex items-center gap-2">
          <div className="min-w-[180px]">
            <DefaultSelectDropdown
              options={[
                { id: "createdAt", label: "Theo ngày tạo" },
                { id: "orderCreatedAt", label: "Theo ngày chốt đơn" },
              ]}
              value={filters.dateFilterType || "createdAt"}
              onChange={(option) => handleFilterChange("dateFilterType", option.id)}
              getLabel={(opt) => opt.label}
              getValue={(opt) => opt.id}
              placeholder="Chọn loại filter..."
              className="w-full"
              buttonClassName="w-full h-[32px] px-2.5 py-1.5 text-[0.775rem] border border-gray-300 rounded flex items-center justify-between bg-white hover:bg-gray-50"
              searchable={false}
              closeAfterSelect
              usePortal
              labelTextClassName="!text-[0.775rem]"
            />
          </div>
          <div className="[&>div>button]:!h-[32px] [&>div>button]:!px-2.5 [&>div>button]:!py-1.5 [&>div>button]:!text-[0.775rem] [&>div>button]:!gap-1.5 [&>div>button_.w-4]:!w-3.5 [&>div>button_.h-4]:!h-3.5 [&>div>button]:!bg-white [&>div>button]:!text-gray-700 [&>div>button]:!border-gray-300 [&>div>button]:hover:!bg-gray-50 [&>div>button.bg-blue-50]:!bg-gray-900 [&>div>button.bg-blue-50]:!text-white [&>div>button.bg-blue-50]:!border-gray-900 [&>div>button.bg-blue-50]:hover:!bg-gray-800">
            <TimeFilter
              selectedPreset={filters.timePreset || "today"}
              selectedFromDate={filters.fromDate ? new Date(filters.fromDate) : null}
              selectedToDate={filters.toDate ? new Date(filters.toDate) : null}
              onTimeRangeChange={handleTimeRangeChange}
              position="right"
            />
          </div>
        </div>
      </div>

      {/* Dropdown Content */}
      <MiniPresence isOpen={isDropdownOpen} initialOpen={false}>
        {({ state, onTransitionEnd }) => (
          <div className="absolute top-full left-0 mt-2 z-50 w-[1200px]">
            {/* Shadow giả - không animate để tránh repaint */}
            <div
              className="absolute inset-0 rounded-sm pointer-events-none"
              style={{
                boxShadow:
                  "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
              }}
              aria-hidden="true"
            />
            <div
              className={clsx(
                "presence-slide motion-item relative bg-white border border-line rounded-sm h-[450px] overflow-y-auto",
                {
                  "presence-slide--enter": state === "enter",
                  "presence-slide--exit": state === "exit",
                },
              )}
              onTransitionEnd={onTransitionEnd}
            >
              <div className="p-4 space-y-4">
                {/* Advanced Search Section - Hiển thị trước */}
                <div className="bg-white space-y-3">
                  {/* Advanced Filters - Luôn hiển thị */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Số điện thoại
                      </label>
                      <SearchInput
                        placeholder="Nhập số điện thoại..."
                        defaultValue={filters.phone || ""}
                        onChange={(value) => handleFilterChange("phone", value)}
                        className="w-full !h-9 !max-h-9"
                        debounceDelay={0}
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
                        debounceDelay={0}
                      />
                    </div>

                    {/* Nguồn dữ liệu (Flow) */}
                    {flowOptions.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Nguồn dữ liệu
                        </label>
                        <DefaultSelectDropdown<{ flowId: string; flowName: string }>
                          options={flowOptions}
                          value={selectedFlow ? getFlowValue(selectedFlow) : null}
                          onChange={(flow) =>
                            handleFilterChange("flowId", flow ? flow.flowId : null)
                          }
                          getLabel={getFlowLabel}
                          getValue={getFlowValue}
                          placeholder="Chọn nguồn"
                          allowClear
                          buttonClassName="h-9 !py-0 !text-sm"
                        />
                      </div>
                    )}

                    {/* Nhóm */}
                    {allGroupOptions.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">Nhóm</label>
                        <DefaultSelectDropdown
                          options={groupOptions}
                          value={selectedGroup ? getGroupValue(selectedGroup) : null}
                          onChange={(group) =>
                            handleFilterChange("groupId", group ? group.groupId : null)
                          }
                          getLabel={getGroupLabel}
                          getValue={getGroupValue}
                          placeholder={filters.flowId ? "Chọn nhóm trong flow" : "Chọn nhóm"}
                          allowClear
                          buttonClassName="h-9 !py-0 !text-sm"
                        />
                      </div>
                    )}

                    {/* Người đảm nhận */}
                    {filteredUserOptions.length > 0 && (
                      <div>
                        <label className="block text-xs font-medium text-gray-700 mb-1">
                          Người đảm nhận
                        </label>
                        <DefaultSelectDropdown<UserInGroup>
                          options={filteredUserOptions}
                          value={selectedAssignedUser ? getUserValue(selectedAssignedUser) : null}
                          onChange={(user) =>
                            handleFilterChange("assignedUserId", user ? user.userId : null)
                          }
                          getLabel={getUserLabel}
                          getValue={getUserValue}
                          placeholder={
                            filters.groupId
                              ? "Chọn người đảm nhận trong nhóm"
                              : "Chọn người đảm nhận"
                          }
                          allowClear
                          buttonClassName="h-9 !py-0 !text-sm"
                        />
                      </div>
                    )}

                    {/* Trạng thái đơn hàng */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Trạng thái đơn hàng
                      </label>
                      <DefaultSelectDropdown
                        options={statusOptions}
                        value={selectedOrderStatus ? selectedOrderStatus.value : null}
                        onChange={(opt) =>
                          handleFilterChange("orderStatus", opt ? opt.value : null)
                        }
                        getLabel={(opt) => opt.label}
                        getValue={(opt) => opt.value}
                        placeholder="Chọn trạng thái đơn hàng"
                        allowClear
                        buttonClassName="h-9 !py-0 !text-sm"
                      />
                    </div>

                    {/* Nhân viên marketing */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Nhân viên quảng cáo
                      </label>
                      <DefaultSelectDropdown
                        options={users || []}
                        value={filters.adsUserId}
                        onChange={(user) =>
                          handleFilterChange("adsUserId", user ? user.id : null)
                        }
                        getLabel={(user) => user.fullName || "Không có tên"}
                        getValue={(user) => user.id}
                        placeholder="Chọn nhân viên marketing"
                        allowClear
                        buttonClassName="h-9 !py-0 !text-sm"
                      />
                    </div>

                    {/* Có đơn hàng / Không có đơn hàng */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Đơn hàng
                      </label>
                      <DefaultSelectDropdown<{ label: string; value: number }>
                        options={[
                          { label: "Có đơn hàng", value: 1 },
                          { label: "Không có đơn hàng", value: 2 },
                        ]}
                        value={
                          filters.hasOrder === true
                            ? 1
                            : filters.hasOrder === false
                              ? 2
                              : null
                        }
                        onChange={(option) =>
                          handleFilterChange(
                            "hasOrder",
                            option
                              ? option.value === 1
                                ? true
                                : option.value === 2
                                  ? false
                                  : undefined
                              : undefined,
                          )
                        }
                        getLabel={(opt) => opt.label}
                        getValue={(opt) => opt.value}
                        placeholder="Chọn trạng thái đơn hàng"
                        allowClear
                        buttonClassName="h-9 !py-0 !text-sm"
                      />
                    </div>

                    {/* Chưa tương tác / Đã tương tác */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Tương tác
                      </label>
                      <DefaultSelectDropdown<{ label: string; value: number }>
                        options={[
                          { label: "Chưa tương tác", value: 1 },
                          { label: "Đã tương tác", value: -1 },
                        ]}
                        value={
                          filters.isPendingInteraction === true
                            ? 1
                            : filters.isPendingInteraction === false
                              ? -1
                              : null
                        }
                        onChange={(option) => {
                          if (option) {
                            if (option.value === 1) {
                              handleFilterChange("isPendingInteraction", true)
                            } else if (option.value === -1) {
                              handleFilterChange("isPendingInteraction", false)
                            }
                          } else {
                            handleFilterChange("isPendingInteraction", undefined)
                          }
                        }}
                        getLabel={(opt) => opt.label}
                        getValue={(opt) => opt.value}
                        placeholder="Chọn trạng thái tương tác"
                        allowClear
                        buttonClassName="h-9 !py-0 !text-sm"
                      />
                    </div>

                    {/* Tác nghiệp cho có người xử lý */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Tác nghiệp chưa có người xử lý
                      </label>
                      <div className="flex items-center h-9">
                        <DefaultCheckbox
                          checked={filters.isUnassigned || false}
                          onChange={(checked) => {
                            handleFilterChange("isUnassigned", checked ? true : undefined)
                          }}
                        />
                        <span className="ml-2 text-xs text-gray-700">
                          Chỉ hiển thị task chưa được gán flow/nhóm/người đảm nhận
                        </span>
                      </div>
                    </div>

                    {/* Tác nghiệp chưa gán cho ads user */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Tác nghiệp chưa gán cho nhân viên quảng cáo
                      </label>
                      <div className="flex items-center h-9">
                        <DefaultCheckbox
                          checked={filters.isUnassignedAdsUser || false}
                          onChange={(checked) => {
                            handleFilterChange(
                              "isUnassignedAdsUser",
                              checked ? true : undefined,
                            )
                          }}
                        />
                        <span className="ml-2 text-xs text-gray-700">
                          Chỉ hiển thị task chưa được gán nhân viên marketing
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Statistics Section - Hiển thị sau */}
                {statistics?.statistics && statistics.statistics.length > 0 && (
                  <div className="border-t border-line pt-4">
                    <div className="flex flex-wrap gap-2">
                      {statistics.statistics.map((stat: any) => {
                        const isSelected = filters.statusIds?.includes(stat.statusId)
                        const pending = Number(stat.pendingInteractionCount)

                        // Format pending number
                        const formattedPending =
                          pending >= 10000
                            ? `${Math.floor(pending / 1000)}k+`
                            : pending >= 1000
                              ? `${Math.floor(pending / 1000)}k+`
                              : pending >= 100
                                ? "99+"
                                : pending

                        return (
                          <button
                            key={stat.statusId}
                            type="button"
                            tabIndex={-1}
                            onClick={() => handleStatusBadgeClick(stat.statusId)}
                            className={clsx(
                              "group outline-none relative flex items-center rounded-sm border text-[0.775rem] font-medium transition-all",
                              isSelected
                                ? "bg-blue-50 border-blue-400 text-blue-700 shadow-sm"
                                : "bg-white border-gray-200 text-slate-700 hover:bg-gray-50",
                            )}
                          >
                            {/* total count */}
                            <p
                              className={clsx("font-medium text-[0.775rem] py-1 px-3 select-none")}
                            >
                              {stat.totalCount}
                            </p>

                            {/* label */}
                            <p
                              className={clsx(
                                "flex items-center justify-between font-medium pl-2 py-1 border-l transition-all select-none",
                                pending ? "pr-2" : "pr-4",
                                isSelected
                                  ? "border-blue-400 text-blue-700"
                                  : "border-gray-200 text-slate-700",
                              )}
                            >
                              <span className="relative top-[0.5px]">{stat.statusLabel}</span>
                            </p>
                            {/* pending notify badge */}
                            {pending > 0 && (
                              <span className="bg-red-400/10 text-red-700 border-l border-l-red-50 text-[0.775rem] py-1 px-3  min-w-[16px] text-center">
                                {formattedPending}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </MiniPresence>
    </div>
  )
}

export default function MarketingHeaderSearch({
  filters,
  onFiltersChange,
  onReloadData,
}: MarketingHeaderSearchProps) {
  return (
    <HeaderSearchContent
      filters={filters}
      onFiltersChange={onFiltersChange}
      onReloadData={onReloadData}
    />
  )
}
