// src/app/(management)/columns/page.tsx
"use client"

import { LabelLinksPanel } from "@/app/(private)/(management-layout)/orders/components/LabelLinksPanel"
import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import { type IntegrationConfig } from "@/features/integration-config"
import { getIntegrationConfigs } from "@/features/integration-config/services/integration-config.service"
import {
  getAllOrders,
  type GetAllOrdersParams,
  getOrderStatistics,
  type GetOrderStatisticsParams,
  type Order,
  type OrderStatisticsItem,
  type PrintShipmentLabelDto,
} from "@/features/orders"
import { usePrintShipmentLabel } from "@/hooks/usePrintShipmentLabel"
import { useTablePagination } from "@/hooks/useTablePagination"
import { ORDERS_KEY } from "@/lib/constants"
import { formatDate, formatViCurrency, queryClientParams } from "@/lib/server"
import {
  ORDER_STATUS_CONFIG,
  OrderStatus,
  SHIPMENT_STATUS_CONFIG,
  ShipmentStatus,
  SHIPPING_PROVIDER_COLORS,
  ShippingProvider,
  ShippingProviderNameMap,
} from "@/lib/shared/enums"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { useQuery } from "@tanstack/react-query"
import clsx from "clsx"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ImPrinter } from "react-icons/im"
import {
  LuColumns3 as Columns3,
  LuChevronRight,
  LuLoader,
  LuTruck,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import OrderShippingModal from "./components/OrderShippingModal"

// StatusDropdownCell Component
interface StatusDropdownCellProps {
  order: Order
  // onStatusUpdate?: (order: Order, status: string) => void
}

function StatusDropdownCell({ order }: StatusDropdownCellProps) {
  const [localOrderStatus, setLocalOrderStatus] = useState<OrderStatus | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const orderStatusOptions = useMemo(() => {
    return Object.values(OrderStatus).map((status) => ({
      value: status,
      label: ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]?.label || status,
    }))
  }, [])

  const currentStatus = localOrderStatus || order.orderStatus
  const statusConfig = ORDER_STATUS_CONFIG[currentStatus as OrderStatus]
  const selectedOption = orderStatusOptions.find((opt) => opt.value === currentStatus)

  // Map badgeColor từ bg-{color}-100 text-{color}-700 sang pattern Badge
  const getBadgeClasses = (badgeColor?: string) => {
    if (!badgeColor) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

    // Extract color từ badgeColor (ví dụ: "bg-blue-100 text-blue-700" -> "blue")
    const colorMatch = badgeColor.match(/bg-(\w+)-100/)
    if (!colorMatch) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

    const color = colorMatch[1]
    return `bg-${color}-50 text-${color}-700 ring-1 ring-${color}-200`
  }

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [isOpen])

  return (
    <div className="relative inline-block" ref={containerRef}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer"
      >
        <Badge colorClasses={getBadgeClasses(statusConfig?.badgeColor)}>
          {selectedOption?.label || statusConfig?.label || order.orderStatus}
        </Badge>
      </div>
      {isOpen && (
        <div className="absolute z-50 top-full left-0 mt-1 bg-white border border-line rounded-md shadow-lg min-w-[160px] max-h-60 overflow-y-auto">
          {orderStatusOptions.map((option) => {
            const optionConfig = ORDER_STATUS_CONFIG[option.value as OrderStatus]
            const isSelected = option.value === currentStatus
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setLocalOrderStatus(option.value as OrderStatus)
                  setIsOpen(false)
                  // TODO: Call API để update order status
                }}
                className={clsx(
                  "w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors",
                  isSelected && "bg-primary/5 font-medium",
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ShipmentStatusDropdownCell Component
interface ShipmentStatusDropdownCellProps {
  shipment: Order["currentShipment"] | Order["lastShipment"]
}

function ShipmentStatusDropdownCell({ shipment }: ShipmentStatusDropdownCellProps) {
  const [localShipmentStatus, setLocalShipmentStatus] = useState<ShipmentStatus | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  if (!shipment?.status) {
    return <div className="text-slate-400 text-[0.72rem]">-</div>
  }

  const shipmentStatusOptions = useMemo(() => {
    return Object.values(ShipmentStatus).map((status) => ({
      value: status,
      label: SHIPMENT_STATUS_CONFIG[status as ShipmentStatus]?.label || status,
    }))
  }, [])

  const currentStatus = localShipmentStatus || shipment.status
  const statusConfig = SHIPMENT_STATUS_CONFIG[currentStatus as ShipmentStatus]

  if (!statusConfig) {
    return <div className="text-slate-400 text-[0.72rem]">-</div>
  }

  const selectedOption = shipmentStatusOptions.find((opt) => opt.value === currentStatus)

  // Map bgColor từ bg-{color}-100 sang pattern Badge (bg-{color}-50 + ring)
  const getShipmentBadgeClasses = (bgColor: string) => {
    // Extract color từ bgColor (ví dụ: "bg-gray-100" -> "gray")
    const colorMatch = bgColor.match(/bg-(\w+)-100/)
    if (!colorMatch) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

    const color = colorMatch[1]
    return `bg-${color}-50 text-${color}-700 ring-1 ring-${color}-200`
  }

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleEsc)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleEsc)
    }
  }, [isOpen])

  return (
    <div className="relative inline-block" ref={containerRef}>
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="cursor-pointer"
      >
        <Badge colorClasses={getShipmentBadgeClasses(statusConfig.bgColor)}>
          {selectedOption?.label || statusConfig.label}
        </Badge>
      </div>
      {isOpen && (
        <div className="absolute z-50 top-full left-0 mt-1 bg-white border border-line rounded-md shadow-lg min-w-[160px] max-h-60 overflow-y-auto">
          {shipmentStatusOptions.map((option) => {
            const optionConfig = SHIPMENT_STATUS_CONFIG[option.value as ShipmentStatus]
            const isSelected = option.value === currentStatus
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setLocalShipmentStatus(option.value as ShipmentStatus)
                  setIsOpen(false)
                  // TODO: Call API để update shipment status
                }}
                className={clsx(
                  "w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors",
                  isSelected && "bg-primary/5 font-medium",
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

// StatusTabs Component with scroll navigation
interface StatusTabsProps {
  selectedStatus: string | null
  onStatusChange: (status: string | null) => void
  statistics?: OrderStatisticsItem[]
  total?: number
}

function StatusTabs({
  selectedStatus,
  onStatusChange,
  statistics = [],
  total = 0,
}: StatusTabsProps) {
  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  // Create a map for quick lookup of statistics by status
  const statisticsMap = useMemo(() => {
    const map = new Map<string, number>()
    statistics.forEach((item) => {
      map.set(item.status, item.count)
    })
    return map
  }, [statistics])

  const allTabs = useMemo(() => {
    return [
      { value: null, label: "Tất cả", count: total },
      ...Object.values(OrderStatus).map((status) => {
        const config = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]
        const count = statisticsMap.get(status) || 0
        return {
          value: status,
          label: config?.label || status,
          count,
        }
      }),
    ]
  }, [statisticsMap, total])

  const updateScrollButtons = useCallback(() => {
    const container = tabsContainerRef.current
    if (!container) return

    const scrollLeft = container.scrollLeft
    const scrollWidth = container.scrollWidth
    const clientWidth = container.clientWidth

    setCanScrollPrev(scrollLeft > 0)
    setCanScrollNext(scrollLeft < scrollWidth - clientWidth - 10)
  }, [])

  useEffect(() => {
    updateScrollButtons()
    const container = tabsContainerRef.current
    if (!container) return

    const resizeObserver = new ResizeObserver(() => {
      updateScrollButtons()
    })
    resizeObserver.observe(container)

    return () => resizeObserver.disconnect()
  }, [updateScrollButtons, allTabs.length])

  const handleNext = () => {
    const container = tabsContainerRef.current
    if (!container) return

    const scrollAmount = container.clientWidth * 0.8
    const newScrollLeft = container.scrollLeft + scrollAmount
    container.scrollTo({
      left: newScrollLeft,
      behavior: "smooth",
    })
  }

  const handlePrev = () => {
    const container = tabsContainerRef.current
    if (!container) return

    const scrollAmount = container.clientWidth * 0.8
    const newScrollLeft = Math.max(0, container.scrollLeft - scrollAmount)
    container.scrollTo({
      left: newScrollLeft,
      behavior: "smooth",
    })
  }

  return (
    <div className="pt-content bg-white">
      <div className="relative flex items-center justify-start px-content gap-2">
        {canScrollPrev && (
          <button
            onClick={handlePrev}
            className="shrink-0 h-full px-2 bg-white/80 backdrop-blur-sm hover:bg-white transition-colors"
            aria-label="Scroll previous"
          >
            <LuChevronRight size={18} className="rotate-180 text-slate-600" />
          </button>
        )}

        <div
          ref={tabsContainerRef}
          className="flex gap-2 items-center overflow-x-auto scrollbar-hide scroll-smooth max-w-[80%]"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          onScroll={() => {
            updateScrollButtons()
          }}
        >
          {allTabs.map((tab) => (
            <button
              key={tab.value || "all"}
              onClick={() => onStatusChange(tab.value)}
              className={clsx(
                "relative flex items-center gap-2 pl-1.5 pr-4 py-1.5 rounded-sm border cursor-pointer transition-all duration-200 whitespace-nowrap",
                "font-medium text-[0.8rem]",
                selectedStatus === tab.value
                  ? "text-primary bg-primary-bg border-primary"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-50/50 border-gray-300",
              )}
            >
              <span
                className={clsx(
                  "px-1.5 py-0.5 rounded text-xs font-medium",
                  selectedStatus === tab.value
                    ? "bg-primary text-white"
                    : "bg-slate-100 text-slate-600",
                )}
              >
                {tab.count}
              </span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {canScrollNext && (
          <button
            onClick={handleNext}
            className="shrink-0 h-full px-2 bg-white/80 backdrop-blur-sm hover:bg-white transition-colors"
            aria-label="Scroll next"
          >
            <LuChevronRight size={18} className="text-slate-600" />
          </button>
        )}
      </div>
    </div>
  )
}

export default function OrdersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { sidebarCollapsed } = useTheme()
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false)
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null)
  const [shippingConfigs, setShippingConfigs] = useState<IntegrationConfig[]>([])
  const [shippingConfigsLoading, setShippingConfigsLoading] = useState(false)

  // Selected status tab
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)

  // Search filters
  const [search, setSearch] = useState<string>("")

  // Pagination
  const { page, limit, setPage, setLimit } = useTablePagination(1, 100)

  // Selected orders for bulk print
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const {
    printing: printingLabels,
    printLabels,
    labelLinks,
    clearLabelLinks,
  } = usePrintShipmentLabel()

  // Build query params for orders list
  const queryParams: GetAllOrdersParams = useMemo(() => {
    const params: GetAllOrdersParams = { page, limit }
    if (selectedStatus) params.status = selectedStatus
    if (search) params.search = search
    return params
  }, [selectedStatus, search, page, limit])

  // Build query params for statistics (same filters but no pagination/status)
  const statisticsParams: GetOrderStatisticsParams = useMemo(() => {
    const params: GetOrderStatisticsParams = {}
    if (search) params.search = search
    return params
  }, [search])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [ORDERS_KEY, queryParams],
    queryFn: () => getAllOrders(queryParams),
    ...queryClientParams,
  })

  const { data: statisticsData, refetch: refetchStatistics } = useQuery({
    queryKey: [`${ORDERS_KEY}-statistics`, statisticsParams],
    queryFn: () => getOrderStatistics(statisticsParams),
    ...queryClientParams,
  })

  const handleDelete = useCallback(
    async (order: Order) => {
      try {
        refetch()
        showToast({
          status: "success",
          title: `Đã cập nhật danh sách đơn`,
          content: `Đơn #${order.orderNumber} đã được xử lý.`,
        })
      } catch (e: any) {
        showToast({
          status: "failed",
          title: e?.message || "Xoá thất bại",
        })
      }
    },
    [refetch],
  )

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  const handleStatusChange = (status: string | null) => {
    setSelectedStatus(status)
    setPage(1) // Reset to first page when changing status
  }

  // const handleStatusUpdate = useCallback(
  //   async (order: Order, newStatus: string) => {
  //     try {
  //       await updateOrderStatus(order.id, newStatus as any)
  //       showToast({
  //         status: "success",
  //         title: "Cập nhật trạng thái thành công",
  //       })
  //       refetch()
  //       refetchStatistics()
  //     } catch (e: any) {
  //       showToast({
  //         status: "failed",
  //         title: e?.message || "Cập nhật thất bại",
  //       })
  //     }
  //   },
  //   [refetch, refetchStatistics],
  // )

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý đơn hàng",
      subTitle: "Quản lý danh mục đơn hàng",
      icon: <Columns3 className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
            refetchStatistics()
          },
        },
      ],
    })
  }, [setHeaderSectionPage, refetch, refetchStatistics])

  const openShippingModal = useCallback(async (order: Order) => {
    setShippingOrderId(order.id)
    setIsShippingModalOpen(true)
    setShippingConfigsLoading(true)
    try {
      const data = await getIntegrationConfigs({ type: IntegrationType.SHIPPING })
      setShippingConfigs(data.filter((item) => item.isActive))
    } catch (error) {
      console.error("Failed to load integration configs", error)
      showToast({
        status: "failed",
        title: "Không thể tải danh sách cấu hình vận chuyển",
      })
    } finally {
      setShippingConfigsLoading(false)
    }
  }, [])

  const closeShippingModal = useCallback(() => {
    setIsShippingModalOpen(false)
    setShippingOrderId(null)
  }, [])

  const handleSubmitShipment = useCallback(async () => {
    // Form đã handle submit và show toast
    // Chỉ refetch data để update UI, KHÔNG đóng modal
    // Modal sẽ tự động update với data mới từ query
    refetch()
  }, [refetch])

  // Handle print labels for selected orders
  const handlePrintLabels = useCallback(async () => {
    if (selectedOrders.size === 0) {
      showToast({
        status: "failed",
        title: "Chưa chọn đơn hàng",
        content: "Vui lòng chọn ít nhất một đơn hàng để in mã vận đơn",
      })
      return
    }

    // Lấy orders từ data hiện tại
    const ordersToPrint = (data?.data || []).filter((order) => selectedOrders.has(order.id))

    // Lọc các orders có shipment với đầy đủ thông tin
    const validOrders: PrintShipmentLabelDto["orders"] = []
    for (const order of ordersToPrint) {
      const shipment = order.currentShipment || order.lastShipment
      if (
        shipment?.id &&
        shipment.trackingNumber &&
        shipment.shippingProvider &&
        shipment.metadata?.configId
      ) {
        validOrders.push({
          shipmentId: shipment.id,
          orderId: order.id,
          trackingCode: shipment.trackingNumber,
          configId: shipment.metadata.configId,
          shippingProvider: shipment.shippingProvider,
        })
      }
    }

    if (validOrders.length === 0) {
      showToast({
        status: "failed",
        title: "Không có đơn hàng hợp lệ",
        content: "Các đơn hàng đã chọn không có đầy đủ thông tin vận đơn để in",
      })
      return
    }

    // Sử dụng hook để xử lý in đơn - không autoOpen để hiển thị list
    const result = await printLabels({ orders: validOrders }, false)

    // Clear selection sau khi in thành công
    if (result.success && result.successCount > 0) {
      setSelectedOrders(new Set())
    }
  }, [selectedOrders, data?.data, printLabels])

  // Toggle select order
  const toggleSelectOrder = useCallback((orderId: string) => {
    setSelectedOrders((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(orderId)) {
        newSet.delete(orderId)
      } else {
        newSet.add(orderId)
      }
      return newSet
    })
  }, [])

  // Toggle select all
  const toggleSelectAll = useCallback(() => {
    const currentPageOrderIds = (data?.data || []).map((order) => order.id)
    const allSelected = currentPageOrderIds.every((id) => selectedOrders.has(id))

    setSelectedOrders((prev) => {
      const newSet = new Set(prev)
      if (allSelected) {
        // Deselect all current page
        currentPageOrderIds.forEach((id) => newSet.delete(id))
      } else {
        // Select all current page
        currentPageOrderIds.forEach((id) => newSet.add(id))
      }
      return newSet
    })
  }, [data?.data, selectedOrders])

  return (
    <section>
      <div className="bg-white">
        {/* Tabs for status filtering */}
        <StatusTabs
          selectedStatus={selectedStatus}
          onStatusChange={handleStatusChange}
          statistics={statisticsData?.statistics}
          total={statisticsData?.total}
        />

        <div className="px-content pt-content">
          {/* Bộ lọc nhanh */}
          <div className="flex gap-3 items-center flex-wrap">
            <SearchInput
              className="w-[400px]"
              placeholder="Tìm theo số đơn, mã đơn ngoài hoặc tên nhân viên…"
              onChange={(value) => setSearch(value)}
              onSubmit={() => {
                setPage(1)
                refetch()
                refetchStatistics()
              }}
              debounceDelay={300}
            />
          </div>
        </div>
      </div>

      <div className="p-content min-h-[calc(100vh-var(--header-height)-var(--header-section-height)-120px)]">
        <OrderTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onDelete={handleDelete}
          setLimit={setLimit}
          onChangePage={handleChangePage}
          onShip={openShippingModal}
          selectedOrders={selectedOrders}
          onToggleSelect={toggleSelectOrder}
          onToggleSelectAll={toggleSelectAll}
        />
      </div>

      <OrderShippingModal
        open={isShippingModalOpen}
        orderId={shippingOrderId}
        configs={shippingConfigs}
        loadingConfigs={shippingConfigsLoading}
        onClose={closeShippingModal}
        onSubmit={handleSubmitShipment}
      />

      {/* Label Links Panel - Fixed bottom right */}
      {labelLinks.length > 0 && (
        <LabelLinksPanel
          links={labelLinks}
          onClose={clearLabelLinks}
          onOpenLink={() => {
            // Link đã được mở trong panel
          }}
        />
      )}

      <div
        className={clsx(
          "z-[103] fixed bottom-0 p-content",
          sidebarCollapsed
            ? "left-[var(--sidebar-width-collapsed)]"
            : "left-[var(--sidebar-width)]",
        )}
      >
        {/* Fixed Print Label Button - Icon Circle with Tooltip */}
        <div className="relative group">
          <button
            type="button"
            onClick={handlePrintLabels}
            disabled={printingLabels || selectedOrders.size === 0}
            className={clsx(
              "w-12 h-12 rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
            )}
          >
            {printingLabels ? (
              <LuLoader size={20} className="animate-spin" />
            ) : (
              <ImPrinter size={20} />
            )}
          </button>

          {/* Tooltip on hover */}
          {!printingLabels && (
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
              <div className="bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded whitespace-nowrap shadow-lg">
                In vận đơn {selectedOrders.size > 0 && `(${selectedOrders.size})`}
                <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-900"></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

interface OrderTableProps {
  loading: boolean
  columnsData: Order[]
  total?: number
  page?: number
  limit?: number
  onDelete: (order: Order) => void
  onShip: (order: Order) => void
  setLimit: (limit: number) => void
  onChangePage: (page: number) => void
  selectedOrders: Set<string>
  onToggleSelect: (orderId: string) => void
  onToggleSelectAll: () => void
}

const OrderTable = React.memo(function OrderTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onDelete,
  onShip,
  setLimit,
  onChangePage,
  selectedOrders,
  onToggleSelect,
  onToggleSelectAll,
  // onStatusUpdate,
}: OrderTableProps) {
  // Check if all current page orders are selected
  const allSelected = useMemo(() => {
    if (columnsData.length === 0) return false
    return columnsData.every((order) => selectedOrders.has(order.id))
  }, [columnsData, selectedOrders])

  const columns: DataColumn<Order>[] = useMemo(
    () => [
      {
        key: "select",
        label: <DefaultCheckbox checked={allSelected} onChange={onToggleSelectAll} title="Chọn tất cả" />,
        className: "w-[50px] min-w-[50px] max-w-[50px] text-center",
        render: (_: any, row: Order) => (
          <div className="flex items-center justify-center">
            <DefaultCheckbox
              checked={selectedOrders.has(row.id)}
              onChange={() => onToggleSelect(row.id)}
              title="Chọn đơn hàng"
            />
          </div>
        ),
      },
      {
        key: "action",
        label: "Hành động",
        className: "w-[120px] min-w-[120px] max-w-[120px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-1">
            {/* Tạm thời bỏ nút edit - không dùng */}
            {/* <SingleIconButton
              tabIndex={-1}
              onClick={() => onUpdate(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<PencilLine size={14} />}
            /> */}

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onShip(row)}
              title="Gửi vận đơn"
              variant="primary"
              icon={<LuTruck size={14} />}
            />

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<Trash2 size={14} />}
            />
          </div>
        ),
      },
      {
        key: "orderNumber",
        field: "orderNumber",
        label: "Mã đơn hàng",
        className: "w-[120px] min-w-[120px] max-w-[120px] truncate",
        render: (_: any, row: Order) => <div className="text-[0.72rem]">#{row.orderNumber}</div>,
      },
      {
        key: "orderStatus",
        label: "Trạng thái đơn hàng",
        className: "w-[140px] min-w-[140px] max-w-[140px]",
        render: (_: any, row: Order) => {
          return <StatusDropdownCell order={row} />
        },
      },
      {
        key: "trackingNumber",
        label: "Mã vận đơn",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment
          if (!shipment?.trackingNumber) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return <div className="text-[0.72rem] tracking-normal">{shipment.trackingNumber}</div>
        },
      },
      {
        key: "shipmentStatus",
        label: "Trạng thái vận đơn",
        className: "w-[140px] min-w-[140px] max-w-[140px]",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment
          return <ShipmentStatusDropdownCell shipment={shipment} />
        },
      },
      {
        key: "shippingProvider",
        label: "Đơn vị vận chuyển",
        className: "w-[180px] min-w-[180px] max-w-[180px]",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment
          if (!shipment?.shippingProvider) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }

          const provider = shipment.shippingProvider as ShippingProvider
          const colorClasses =
            SHIPPING_PROVIDER_COLORS[provider] || "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

          return <Badge colorClasses={colorClasses}>{ShippingProviderNameMap[provider]}</Badge>
        },
      },
      {
        key: "shipmentCreator",
        label: "Người tạo vận đơn",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment
          if (!shipment?.creator) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return <div className="text-[0.72rem]">{shipment.creator.fullName}</div>
        },
      },
      {
        key: "creator",
        label: "Người tạo đơn",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          return <div className="text-[0.72rem]">{row.creator?.fullName}</div>
        },
      },
      {
        key: "customerName",
        label: "Tên khách hàng",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          if (!row.customer?.name) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return <div className="text-[0.72rem]">{row.customer.name}</div>
        },
      },
      {
        key: "customerPhone",
        label: "Số điện thoại",
        className: "w-[130px] min-w-[130px] max-w-[130px] truncate",
        render: (_: any, row: Order) => {
          const phone = row.customer?.phones?.[row.customer?.phones?.length - 1]?.national
          if (!phone) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return <div className="text-[0.72rem]">{phone}</div>
        },
      },
      {
        key: "totalAmount",
        label: "Tổng tiền",
        className: "w-[120px] min-w-[120px] max-w-[120px] truncate",
        render: (_: any, row: Order) => {
          return (
            <div className="text-[0.72rem] tracking-normal">
              {formatViCurrency(row.totalAmount)}
            </div>
          )
        },
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "w-[130px] min-w-[130px] max-w-[130px]",
        render: (_: any, row: Order) => (
          <div className="text-[0.72rem] tracking-normal">
            {formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}
          </div>
        ),
      },

      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[130px] min-w-[130px] max-w-[130px]",
        render: (_: any, row: Order) => (
          <div className="text-[0.72rem] tracking-normal">
            {formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}
          </div>
        ),
      },
    ],
    [onDelete, onShip, selectedOrders, onToggleSelect, allSelected, onToggleSelectAll],
  )

  return (
    <DataTable
      data={columnsData}
      columns={columns}
      loading={loading}
      page={page}
      limit={limit}
      totalItems={total}
      onPageChange={onChangePage}
      setLimit={setLimit}
      size="compact"
    />
  )
})
