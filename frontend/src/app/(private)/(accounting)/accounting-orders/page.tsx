"use client"

import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import { showErrorToast, showSuccessToast, showToast } from "@/components/common/ToastMessage"
import { useTheme } from "@/context/ThemeContext"
import { createManualVatInvoices } from "@/features/accounting"
import { type IntegrationConfig } from "@/features/integration-config"
import { getIntegrationConfigs } from "@/features/integration-config/services/integration-config.service"
import {
  type GetAllOrdersParams,
  type GetOrderStatisticsParams,
  type Order,
  useOrdersQuery,
  useOrderStatisticsQuery,
} from "@/features/orders"
import { FILTER_STORAGE_KEYS, useFilterStorage } from "@/hooks/useFilterStorage"
import { formatDate, formatViCurrency } from "@/lib/server"
import { formatLocalDateTime, startOfDay, startOfNextDay } from "@/lib/server/formatDate"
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
import clsx from "clsx"
import React, { useCallback, useMemo, useState } from "react"
import { LuLoader, LuPackage } from "react-icons/lu"
import { TbFileInvoice, TbHistory, TbTruckDelivery } from "react-icons/tb"
import OrderFilter from "./components/OrderFilter"
import OrderHistoryModal from "./components/OrderHistoryModal"
import OrderShippingModal from "./components/OrderShippingModal"

export default function AccountingOrdersPage() {
  const { sidebarCollapsed } = useTheme()

  // Shipping modal state
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false)
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null)
  const [orderNumber, setOrderNumber] = useState<number | null>(null)
  const [shippingConfigs, setShippingConfigs] = useState<IntegrationConfig[]>([])
  const [shippingConfigsLoading, setShippingConfigsLoading] = useState(false)

  // History modal state
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [historyOrderId, setHistoryOrderId] = useState<string | null>(null)

  // Date filter - Mặc định chọn "Hôm nay"
  const getTodayDateRange = () => {
    const now = new Date()
    const from = startOfDay(now)
    const to = startOfNextDay(now)
    return {
      from: formatLocalDateTime(from),
      to: formatLocalDateTime(to),
    }
  }

  const todayRange = getTodayDateRange()

  // Type for filters with UI-specific fields
  type OrderFilters = GetAllOrdersParams & {
    page: number
    limit: number
    timePreset?: TimePreset
  }

  // Default filters
  const getDefaultFilters = (): OrderFilters => ({
    page: 1,
    limit: 50,
    timePreset: "today",
    fromDate: todayRange.from,
    toDate: todayRange.to,
    status: undefined,
    customerSearch: undefined,
    orderSearch: undefined,
    shipmentSearch: undefined,
    hasShipment: undefined,
    shippingProvider: undefined,
    isPrinted: undefined,
    hasVatInvoice: undefined,
    hasTaxCode: undefined,
  })

  // Use filter storage hook
  const {
    filters,
    updateFilters,
  } = useFilterStorage<OrderFilters>({
    storageKey: FILTER_STORAGE_KEYS.ORDER,
    defaultFilters: getDefaultFilters(),
    overrideFilters: {
      page: 1,
      limit: 50,
    },
  })

  // Build query params for statistics
  const statisticsParams: GetOrderStatisticsParams = useMemo(() => {
    const params: GetOrderStatisticsParams = {}
    if (filters.customerSearch) params.customerSearch = filters.customerSearch
    if (filters.orderSearch) params.orderSearch = filters.orderSearch
    if (filters.shipmentSearch) params.shipmentSearch = filters.shipmentSearch
    return params
  }, [filters.customerSearch, filters.orderSearch, filters.shipmentSearch])

  // Use query hooks
  const { data, isLoading, refetch, isRefetching } = useOrdersQuery(filters)
  const { data: statisticsData, refetch: refetchStatistics } =
    useOrderStatisticsQuery(statisticsParams)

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
    updateFilters({ page: newPage })
  }

  const handleSearchSubmit = useCallback(() => {
    refetch()
    refetchStatistics()
  }, [refetch, refetchStatistics])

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

  // Selected orders for bulk actions
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const [creatingInvoices, setCreatingInvoices] = useState(false)

  // Handle create manual VAT invoices
  const handleCreateManualVatInvoices = useCallback(async () => {
    if (selectedOrders.size === 0) {
      showToast({
        status: "failed",
        title: "Chưa chọn đơn hàng",
        content: "Vui lòng chọn ít nhất một đơn hàng để xuất hóa đơn",
      })
      return
    }

    try {
      setCreatingInvoices(true)

      // Lấy orders từ data hiện tại
      const ordersToPrint = (data?.data || []).filter((order) => selectedOrders.has(order.id))

      // Lọc các orders có shipment với đầy đủ thông tin
      const validOrders: string[] = []

      for (const order of ordersToPrint) {
        const shipment = order.currentShipment || order.lastShipment
        if (
          shipment?.id &&
          shipment.trackingNumber &&
          shipment.shippingProvider &&
          shipment.metadata?.configId
        ) {
          validOrders.push(order.id)
        }
      }

      if (validOrders.length === 0) {
        showToast({
          status: "failed",
          title: "Không có đơn hàng hợp lệ",
          content: "Các đơn hàng đã chọn không có đầy đủ thông tin vận đơn để xuất hóa đơn",
        })
        return
      }

      // Sử dụng API để xuất hóa đơn
      const result = await createManualVatInvoices({ orderIds: validOrders })

      const { successOrders, failedOrders } = result.data ?? {}

      if (successOrders && successOrders.length > 0) {
        setSelectedOrders((prev) => {
          const next = new Set(prev)

          successOrders.forEach((o) => {
            next.delete(o.id)
          })

          return next
        })

        showSuccessToast({
          title: `${successOrders.length} đơn hàng xuất hóa đơn thành công`,
          content: `Đã xuất hóa đơn cho ${successOrders.length} đơn hàng`,
        })

        refetch()
      }

      if (failedOrders && failedOrders.length > 0) {
        showToast({
          status: "failed",
          title: `${failedOrders.length} đơn hàng xuất hóa đơn thất bại`,
          content: failedOrders.map((o) => `• ${o.id}: ${o.message}`).join("\n"),
        })
      }

      if (
        successOrders && successOrders.length === 0 &&
        failedOrders && failedOrders.length === 0
      ) {
        showToast({
          status: "failed",
          title: `Không có đơn hàng hợp lệ`,
          content: `Không có đơn hàng hợp lệ để xuất hóa đơn`,
        })
      }

    } catch (error: any) {
      showErrorToast({
        title: "Xuất hóa đơn thất bại",
        content: error?.message || "Đã có lỗi xảy ra",
      })
    } finally {
      setCreatingInvoices(false)
    }
  }, [selectedOrders, data?.data, refetch])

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
    <section className="pb-20">
      <div className="bg-white">
        <div className="px-content pt-content">
          <OrderFilter
            filters={filters}
            onFilterChange={updateFilters}
            statistics={statisticsData?.statistics}
            total={statisticsData?.total}
            onSearchSubmit={handleSearchSubmit}
          />
        </div>
      </div>

      <div className="p-content">
        <OrderTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onDelete={handleDelete}
          setLimit={(limit: number) => updateFilters({ limit })}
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
      />

      <OrderHistoryModal
        open={isHistoryModalOpen}
        orderId={historyOrderId}
        onClose={closeHistoryModal}
      />

      {/* Fixed Invoice Button - Icon Circle with Tooltip */}
      <div
        className={clsx(
          "z-[103] fixed bottom-0 p-content flex gap-2",
          sidebarCollapsed
            ? "left-[var(--sidebar-width-collapsed)]"
            : "left-[var(--sidebar-width)]",
        )}
      >
        <div className="relative group">
          <button
            type="button"
            onClick={handleCreateManualVatInvoices}
            disabled={creatingInvoices || selectedOrders.size === 0}
            className={clsx(
              "w-12 h-12 rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-100 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
            )}
          >
            {creatingInvoices ? (
              <LuLoader size={20} className="animate-spin" />
            ) : (
              <TbFileInvoice size={20} />
            )}
          </button>

          {/* Tooltip on hover */}
          {!creatingInvoices && (
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
              <div className="bg-slate-900 text-white text-xs font-medium px-3 py-1.5 rounded whitespace-nowrap shadow-lg">
                Xuất hóa đơn VAT {selectedOrders.size > 0 && `(${selectedOrders.size})`}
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
}: OrderTableProps) {
  // Check if all current page orders are selected
  const allSelected = useMemo(() => {
    if (columnsData.length === 0) return false
    return columnsData.every((order) => selectedOrders.has(order.id))
  }, [columnsData, selectedOrders])

  // Map bgColor từ bg-{color}-100 sang pattern Badge
  const getBadgeClasses = (bgColor: string) => {
    const colorMatch = bgColor.match(/bg-(\w+)-100/)
    if (!colorMatch) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"
    const color = colorMatch[1]
    return `bg-${color}-50 text-${color}-700 ring-1 ring-${color}-200`
  }

  const columns: DataColumn<Order>[] = useMemo(
    () => [
      {
        key: "select",
        label: (
          <DefaultCheckbox checked={allSelected} onChange={onToggleSelectAll} title="Chọn tất cả" />
        ),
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
        className: "text-center w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row) => (
          <div className="w-full justify-center flex items-center gap-1">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onViewHistory(row)}
              title="Xem lịch sử"
              variant="primary"
              icon={<TbHistory size={15} />}
            />

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onShip(row)}
              title="Xem vận đơn"
              variant="primary"
              icon={<TbTruckDelivery size={16} />}
            />
          </div>
        ),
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
        key: "orderNumber",
        field: "orderNumber",
        label: "Mã đơn hàng",
        className: "w-[120px] min-w-[120px] max-w-[120px] truncate",
        render: (_: any, row: Order) => <div className="text-[0.72rem]">#{row.orderNumber}</div>,
      },
      {
        key: "date",
        label: "Thông tin đơn hàng",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: Order) => (
          <div className="space-y-1 font-semibold text-[0.675rem]">
            {row.currentShipment && row.currentShipment.printedAt ? (
              <div className="text-green-700">
                Đã in lúc {formatDate(row.currentShipment.printedAt, "HH:mm dd/MM/yyyy")}
              </div>
            ) : (
              <div className="text-amber-700">- Chưa in vận đơn</div>
            )}
            {row.vatInvoicedAt ? (
              <div className="mt-1 text-green-700">
                Đã xuất hóa đơn lúc {formatDate(row.vatInvoicedAt, "HH:mm dd/MM/yyyy")}
              </div>
            ) : (
              <div className="mt-1 text-yellow-700">- Chưa xuất hóa đơn</div>
            )}
          </div>
        ),
      },
      {
        key: "orderStatus",
        label: "Trạng thái đơn hàng",
        className: "w-[140px] min-w-[140px] max-w-[140px]",
        render: (_: any, row: Order) => {
          const statusConfig =
            ORDER_STATUS_CONFIG[row.orderStatus as keyof typeof ORDER_STATUS_CONFIG]

          return (
            <Badge colorClasses={getBadgeClasses(statusConfig.badgeColor)}>
              {statusConfig.label}
            </Badge>
          )
        },
      },
      {
        key: "trackingNumber",
        label: "Mã vận đơn",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment

          return (
            <div className="flex justify-between gap-3 items-center">
              <div className="">
                <div className="text-[0.725rem] font-semibold tracking-normal truncate leading-6">
                  {shipment?.trackingNumber || "-"}
                </div>
              </div>
              {shipment && (
                <div className="min-w-max">
                  <SingleIconButton
                    tabIndex={-1}
                    onClick={() => onShip(row)}
                    title="Xem vận đơn"
                    variant="primary"
                    icon={<LuPackage size={14} />}
                  />
                </div>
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
          if (!shipment?.status) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }

          const statusConfig = SHIPMENT_STATUS_CONFIG[shipment.status as ShipmentStatus]

          if (!statusConfig) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }

          return (
            <Badge colorClasses={getBadgeClasses(statusConfig.bgColor)}>{statusConfig.label}</Badge>
          )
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
        key: "customerTaxCode",
        label: "Mã số thuế",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          if (!row.customerTaxCode) {
            return <div className="text-slate-400 text-[0.72rem]">-</div>
          }
          return <div className="text-[0.72rem]">{row.customerTaxCode}</div>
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
    [
      onDelete,
      onShip,
      onViewHistory,
      selectedOrders,
      onToggleSelect,
      allSelected,
      onToggleSelectAll,
    ],
  )

  // Function để style row: background vàng nhẹ nếu đơn urgent và confirmed
  const getRowClassName = useCallback((row: Order) => {
    if (row.isUrgent && row.orderStatus === OrderStatus.CONFIRMED) {
      return "!bg-yellow-50 hover:!bg-yellow-100"
    }
    return ""
  }, [])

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
      getRowClassName={getRowClassName}
      containerClassName={"2xl:!max-h-[60vh] 3xl:!max-h-[60vh] max-h-[50vh]"}
    />
  )
})
