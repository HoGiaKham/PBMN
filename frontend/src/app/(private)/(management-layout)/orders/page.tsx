// src/app/(management)/columns/page.tsx
"use client"

import { LabelLinksPanel } from "@/app/(private)/(management-layout)/orders/components/LabelLinksPanel"
import OrderFilter from "@/app/(private)/(management-layout)/orders/components/OrderFilter"
import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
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
  type PrintShipmentLabelDto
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
import React, { useCallback, useEffect, useMemo, useState } from "react"
import { ImPrinter } from "react-icons/im"
import {
  LuColumns3 as Columns3,
  LuHistory,
  LuLoader,
  LuTruck,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2
} from "react-icons/lu"
import OrderHistoryModal from "./components/OrderHistoryModal"
import OrderShippingModal from "./components/OrderShippingModal"

// StatusDropdownCell Component - Simple display only
interface StatusDropdownCellProps {
  order: Order
}

function StatusDropdownCell({ order }: StatusDropdownCellProps) {
  const statusConfig = ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
  return (
    <Badge colorClasses={statusConfig?.badgeColor || "bg-slate-50 text-slate-700 ring-1 ring-slate-200"}>
      {statusConfig?.label || order.orderStatus}
    </Badge>
  )
}

// ShipmentStatusDropdownCell Component - Simple display only
interface ShipmentStatusDropdownCellProps {
  shipment: Order["currentShipment"] | Order["lastShipment"]
}

function ShipmentStatusDropdownCell({ shipment }: ShipmentStatusDropdownCellProps) {
  if (!shipment?.status) {
    return <div className="text-slate-400 text-[0.72rem]">-</div>
  }

  const statusConfig = SHIPMENT_STATUS_CONFIG[shipment.status as ShipmentStatus]
  if (!statusConfig) {
    return <div className="text-slate-400 text-[0.72rem]">-</div>
  }

  // Map bgColor từ bg-{color}-100 sang pattern Badge
  const getShipmentBadgeClasses = (bgColor: string) => {
    const colorMatch = bgColor.match(/bg-(\w+)-100/)
    if (!colorMatch) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
    const color = colorMatch[1]
    return `bg-${color}-50 text-${color}-700 ring-1 ring-${color}-200`
  }

  return (
    <Badge colorClasses={getShipmentBadgeClasses(statusConfig.bgColor)}>
      {statusConfig.label}
    </Badge>
  )
}

// StatusDropdown Component - Replaces StatusTabs
interface StatusDropdownProps {
  selectedStatus: string | null
  onStatusChange: (status: string | null) => void
  statistics?: OrderStatisticsItem[]
  total?: number
}

function StatusDropdown({
  selectedStatus,
  onStatusChange,
  statistics = [],
  total = 0,
}: StatusDropdownProps) {
  const statisticsMap = useMemo(() => {
    const map = new Map<string, number>()
    statistics.forEach((item) => {
      map.set(item.status, item.count)
    })
    return map
  }, [statistics])

  const statusOptions = useMemo(() => {
    return [
      { value: null, label: `Tất cả (${total})` },
      ...Object.values(OrderStatus).map((status) => {
        const config = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]
        const count = statisticsMap.get(status) || 0
        return {
          value: status,
          label: `${config?.label || status} (${count})`,
        }
      }),
    ]
  }, [statisticsMap, total])

  return (
    <DefaultSelectDropdown
      label="Trạng thái đơn hàng"
      options={statusOptions}
      value={selectedStatus}
      getLabel={(opt) => opt.label}
      getValue={(opt) => opt.value}
      onChange={(opt) => onStatusChange(opt?.value)}
      buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto"
      labelTextClassName="!text-sm"
      dropdownClassName="!min-w-[200px]"
      optionTextClassName="!text-sm"
      labelClassName="!py-2 !px-3"
      usePortal={true}
    />
  )
}

export default function OrdersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { sidebarCollapsed } = useTheme()
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false)
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null)
  const [orderNumber, setOrderNumber] = useState<number | null>(null)
  const [shippingConfigs, setShippingConfigs] = useState<IntegrationConfig[]>([])
  const [shippingConfigsLoading, setShippingConfigsLoading] = useState(false)

  // History modal state
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [historyOrderId, setHistoryOrderId] = useState<string | null>(null)

  // Selected status tab
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)

  // Shipment filter: "all" | "has_shipment" | "no_shipment"
  const [shipmentFilter, setShipmentFilter] = useState<"all" | "has_shipment" | "no_shipment">("all")

  // Provider filter
  const [providerFilter, setProviderFilter] = useState<ShippingProvider | "all">("all")

  // Printed filter: "all" | "printed" | "not_printed"
  const [printedFilter, setPrintedFilter] = useState<"all" | "printed" | "not_printed">("all")

  // Search filters - tách riêng
  const [customerSearch, setCustomerSearch] = useState<string>("")
  const [orderSearch, setOrderSearch] = useState<string>("")
  const [shipmentSearch, setShipmentSearch] = useState<string>("")

  // Pagination
  const { page, limit, setPage, setLimit } = useTablePagination(1, 50)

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
    if (customerSearch) params.customerSearch = customerSearch
    if (orderSearch) params.orderSearch = orderSearch
    if (shipmentSearch) params.shipmentSearch = shipmentSearch
    if (shipmentFilter !== "all") params.hasShipment = shipmentFilter === "has_shipment"
    if (providerFilter !== "all") params.shippingProvider = providerFilter
    if (printedFilter !== "all") params.isPrinted = printedFilter === "printed"
    return params
  }, [selectedStatus, customerSearch, orderSearch, shipmentSearch, shipmentFilter, providerFilter, printedFilter, page, limit])

  // Build query params for statistics (same filters but no pagination/status)
  const statisticsParams: GetOrderStatisticsParams = useMemo(() => {
    const params: GetOrderStatisticsParams = {}
    if (customerSearch) params.customerSearch = customerSearch
    if (orderSearch) params.orderSearch = orderSearch
    if (shipmentSearch) params.shipmentSearch = shipmentSearch
    return params
  }, [customerSearch, orderSearch, shipmentSearch])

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

  const handleShipmentFilterChange = (filter: "all" | "has_shipment" | "no_shipment") => {
    setShipmentFilter(filter)
    setPage(1) // Reset to first page when changing filter
  }

  const handleProviderFilterChange = (provider: ShippingProvider | "all") => {
    setProviderFilter(provider)
    setPage(1) // Reset to first page when changing filter
  }

  const handlePrintedFilterChange = (filter: "all" | "printed" | "not_printed") => {
    setPrintedFilter(filter)
    setPage(1) // Reset to first page when changing filter
  }

  const handleSearchSubmit = useCallback(() => {
    setPage(1)
    refetch()
    refetchStatistics()
  }, [refetch, refetchStatistics])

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
    setOrderNumber(order.orderNumber)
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

  const openHistoryModal = useCallback((order: Order) => {
    setHistoryOrderId(order.id)
    setIsHistoryModalOpen(true)
  }, [])

  const closeHistoryModal = useCallback(() => {
    setIsHistoryModalOpen(false)
    setHistoryOrderId(null)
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
        <div className="px-content pt-content">
          {/* Bộ lọc nhanh - Grid responsive */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7 gap-3 items-center">
            {/* Status Dropdown */}
            <div className="sm:col-span-1">
              <StatusDropdown
                selectedStatus={selectedStatus}
                onStatusChange={handleStatusChange}
                statistics={statisticsData?.statistics}
                total={statisticsData?.total}
              />
            </div>

            {/* Shipment Filter Dropdown */}
            <div className="sm:col-span-1">
              <DefaultSelectDropdown
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "has_shipment", label: "Đã vận đơn" },
                  { value: "no_shipment", label: "Chưa vận đơn" },
                ]}
                value={shipmentFilter}
                label="Trạng thái vận đơn"
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handleShipmentFilterChange(opt?.value as "all" | "has_shipment" | "no_shipment")}
                buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full"
                labelTextClassName="!text-sm"
                dropdownClassName="!min-w-[150px]"
                optionTextClassName="!text-sm"
                labelClassName="!py-2 !px-3"
                usePortal={true}
              />
            </div>

            {/* Printed Filter Dropdown */}
            <div className="sm:col-span-1">
              <DefaultSelectDropdown
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "printed", label: "Đã in vận đơn" },
                  { value: "not_printed", label: "Chưa in vận đơn" },
                ]}
                value={printedFilter}
                label="Trạng thái in vận đơn"
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handlePrintedFilterChange(opt?.value as "all" | "printed" | "not_printed")}
                buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full"
                labelTextClassName="!text-sm"
                dropdownClassName="!min-w-[150px]"
                optionTextClassName="!text-sm"
                labelClassName="!py-2 !px-3"
                usePortal={true}
              />
            </div>

            {/* Provider Filter Dropdown */}
            <div className="sm:col-span-1">
              <DefaultSelectDropdown
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: ShippingProvider.GHTK, label: ShippingProviderNameMap[ShippingProvider.GHTK] },
                  { value: ShippingProvider.GHN, label: ShippingProviderNameMap[ShippingProvider.GHN] },
                  { value: ShippingProvider.VIETTEL_POST, label: ShippingProviderNameMap[ShippingProvider.VIETTEL_POST] },
                ]}
                value={providerFilter}
                label="Đơn vị vận chuyển"
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) => handleProviderFilterChange(opt?.value as ShippingProvider | "all")}
                buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full"
                labelTextClassName="!text-sm"
                dropdownClassName="!min-w-[180px]"
                optionTextClassName="!text-sm"
                labelClassName="!py-2 !px-3"
                usePortal={true}
                placeholder="Đơn vị vận chuyển"
              />
            </div>

            {/* Order Filter - 3 search inputs */}
            <div className="sm:col-span-2 lg:col-span-3 xl:col-span-3 2xl:col-span-3">
              <OrderFilter
                customerSearch={customerSearch}
                orderSearch={orderSearch}
                shipmentSearch={shipmentSearch}
                onCustomerSearchChange={setCustomerSearch}
                onOrderSearchChange={setOrderSearch}
                onShipmentSearchChange={setShipmentSearch}
                onSearchSubmit={handleSearchSubmit}
              />
            </div>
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
          onViewHistory={openHistoryModal}
          selectedOrders={selectedOrders}
          onToggleSelect={toggleSelectOrder}
          onToggleSelectAll={toggleSelectAll}
        />
      </div>

      <OrderShippingModal
        open={isShippingModalOpen}
        orderId={shippingOrderId}
        orderNumber={orderNumber}
        configs={shippingConfigs}
        loadingConfigs={shippingConfigsLoading}
        onClose={closeShippingModal}
        onSubmit={handleSubmitShipment}
      />

      <OrderHistoryModal
        open={isHistoryModalOpen}
        orderId={historyOrderId}
        onClose={closeHistoryModal}
      />

      {/* Label Links Panel - Fixed bottom right, luôn hiển thị */}
      <LabelLinksPanel
        links={labelLinks}
        onClose={clearLabelLinks}
        onOpenLink={() => {
          // Link đã được mở trong panel
        }}
      />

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
  onViewHistory: (order: Order) => void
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
  onViewHistory,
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
              onClick={() => onViewHistory(row)}
              title="Xem lịch sử"
              variant="primary"
              icon={<LuHistory size={14} />}
            />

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
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment
          if (!shipment?.trackingNumber) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return (
            <div className="flex flex-col gap-1">
              <div className="text-[0.72rem] tracking-normal truncate">{shipment.trackingNumber}</div>
              {/* Text trạng thái in vận đơn */}
              {shipment.printedAt ? (
                <div className="text-[0.65rem] text-green-700">
                  Đã in lúc {formatDate(shipment.printedAt, "HH:mm dd/MM/yyyy")}
                </div>
              ) : (
                <div className="text-[0.65rem] text-amber-700">Chưa in vận đơn</div>
              )}
            </div>
          )
        },
      },
      {
        key: "shipmentStatus",
        label: "Trạng thái vận đơn",
        className: "w-[160px] min-w-[160px] max-w-[160px]",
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
    [onDelete, onShip, onViewHistory, selectedOrders, onToggleSelect, allSelected, onToggleSelectAll],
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
