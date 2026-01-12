// src/app/(management)/columns/page.tsx
"use client"

import { LabelLinksPanel } from "@/app/(private)/(management-layout)/orders/components/LabelLinksPanel"
import OrderFilter from "@/app/(private)/(management-layout)/orders/components/OrderFilter"
import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultCheckbox from "@/components/common/form/DefaultCheckbox"
import { showErrorToast, showSuccessToast, showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { useTheme } from "@/context/ThemeContext"
import { createManualVatInvoices } from "@/features/accounting"
import { type IntegrationConfig } from "@/features/integration-config"
import { getIntegrationConfigs } from "@/features/integration-config/services/integration-config.service"
import {
  getAllOrders,
  type GetAllOrdersParams,
  getOrderStatistics,
  type GetOrderStatisticsParams,
  type Order,
  type PrintShipmentLabelDto
} from "@/features/orders"
import { updateTelesalesTaskByOrder } from "@/features/telesales/services/telesales-task.service"
import { usePrintShipmentLabel } from "@/hooks/usePrintShipmentLabel"
import { useTablePagination } from "@/hooks/useTablePagination"
import { ORDERS_KEY } from "@/lib/constants"
import { formatDate, formatViCurrency, httpUploadRequest, queryClientParams } from "@/lib/server"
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
import {
  LuColumns3 as Columns3,
  LuLoader,
  LuPackage,
  LuRotateCcw as RotateCcw
} from "react-icons/lu"
import { TbClipboardCheck, TbFileInvoice, TbHistory, TbPrinter, TbTruckDelivery } from "react-icons/tb"
import OrderHistoryModal from "./components/OrderHistoryModal"
import OrderShippingModal from "./components/OrderShippingModal"
import UpdateOrderShippingModal from "./components/UpdateOrderShippingModal"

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

export default function OrdersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const { sidebarCollapsed } = useTheme()
  const [isShippingModalOpen, setIsShippingModalOpen] = useState(false)
  const [shippingOrderId, setShippingOrderId] = useState<string | null>(null)
  const [orderNumber, setOrderNumber] = useState<number | null>(null)
  const [shippingConfigs, setShippingConfigs] = useState<IntegrationConfig[]>([])
  const [shippingConfigsLoading, setShippingConfigsLoading] = useState(false)

  // Update shipping modal state
  const [isUpdateShippingModalOpen, setIsUpdateShippingModalOpen] = useState(false)
  const [updateShippingOrderId, setUpdateShippingOrderId] = useState<string | null>(null)
  const [updateShippingOrderNumber, setUpdateShippingOrderNumber] = useState<number | null>(null)
  const [updateShippingOrder, setUpdateShippingOrder] = useState<Order | null>(null)
  const [updateShippingConfigs, setUpdateShippingConfigs] = useState<IntegrationConfig[]>([])
  const [updateShippingConfigsLoading, setUpdateShippingConfigsLoading] = useState(false)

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

  // Date filter - Mặc định chọn "Hôm nay"
  const getTodayDateRange = () => {
    const now = new Date()
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0)
    const to = new Date()
    return { from, to }
  }

  const todayRange = getTodayDateRange()
  const [timePreset, setTimePreset] = useState<TimePreset>("today")
  const [fromDate, setFromDate] = useState<Date | null>(todayRange.from)
  const [toDate, setToDate] = useState<Date | null>(todayRange.to)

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

  // Helper function to format date to YYYY-MM-DD (chỉ ngày, bỏ giờ)
  const formatDateForAPI = (date: Date | null): string | undefined => {
    if (!date) return undefined
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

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
    if (fromDate) params.fromDate = formatDateForAPI(fromDate)
    if (toDate) params.toDate = formatDateForAPI(toDate)
    return params
  }, [selectedStatus, customerSearch, orderSearch, shipmentSearch, shipmentFilter, providerFilter, printedFilter, fromDate, toDate, page, limit])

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

  const handleUpdateTelesalesByOrder = useCallback(
    async (order: Order) => {
      if (!confirm(`Bạn có chắc chắn muốn cập nhật tác nghiệp cho đơn hàng #${order.orderNumber}?`)) {
        return
      }

      try {
        const result = await updateTelesalesTaskByOrder(order.id)
        showToast({
          status: "success",
          title: "Cập nhật thành công",
          content: `Đã cập nhật tác nghiệp cho đơn hàng #${order.orderNumber}`,
        })
        refetch()
      } catch (e: any) {
        showToast({
          status: "failed",
          title: "Cập nhật thất bại",
          content: e?.message || "Không thể cập nhật tác nghiệp",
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

  const handleTimeRangeChange = useCallback(
    (preset: TimePreset, from: Date | null, to: Date | null) => {
      setTimePreset(preset)
      setFromDate(from)
      setToDate(to)
      setPage(1) // Reset to first page when changing date filter
    },
    [],
  )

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

  const openUpdateShippingModal = useCallback(async (order: Order) => {
    setUpdateShippingOrderId(order.id)
    setUpdateShippingOrderNumber(order.orderNumber)
    setUpdateShippingOrder(order)
    setIsUpdateShippingModalOpen(true)
    setUpdateShippingConfigsLoading(true)
    try {
      const data = await getIntegrationConfigs({ type: IntegrationType.SHIPPING })
      setUpdateShippingConfigs(data.filter((item) => item.isActive))
    } catch (error) {
      console.error("Failed to load integration configs", error)
      showToast({
        status: "failed",
        title: "Không thể tải danh sách cấu hình vận chuyển",
      })
    } finally {
      setUpdateShippingConfigsLoading(false)
    }
  }, [])

  const closeUpdateShippingModal = useCallback(() => {
    setIsUpdateShippingModalOpen(false)
    setUpdateShippingOrderId(null)
    setUpdateShippingOrder(null)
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

  // Handle print labels for selected orders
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

      // Sử dụng hook để xử lý in đơn - không autoOpen để hiển thị list
      const result = await createManualVatInvoices({ orderIds: validOrders })

      const { successOrders, failedOrders } = result.data ?? {}

      if (successOrders && successOrders.length > 0) {
        setSelectedOrders(prev => {
          const next = new Set(prev)

          successOrders.forEach(o => {
            next.delete(o.id)
          })

          return next
        })

        showSuccessToast({
          title: `${successOrders.length} đơn hàng xuất hóa đơn thành công`,
          content: `Đã xuất hóa đơn cho ${successOrders.length} đơn hàng`,
        })
      }

      if (failedOrders && failedOrders.length > 0) {
        showToast({
          status: "failed",
          title: `${failedOrders.length} đơn hàng xuất hóa đơn thất bại`,
          content: failedOrders
            .map(o => `• ${o.id}: ${o.message}`)
            .join("\n"),
        })
      }
    } catch (error: any) {
      showErrorToast({
        title: "Xuất hóa đơn thất bại",
        content: error?.message || "Đã có lỗi xảy ra",
      })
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

  const [file, setFile] = useState<File | null>(null);

  const handleUpload = async () => {
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    const blob = await httpUploadRequest('/orders/excel-report-order', formData, { responseType: 'blob' })

    const url = window.URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'result.xlsx';
    a.click();
  };

  return (
    <section className="pb-20">
      <div className="bg-white">
        <div className="px-content pt-content">
          <OrderFilter
            selectedStatus={selectedStatus}
            onStatusChange={handleStatusChange}
            statistics={statisticsData?.statistics}
            total={statisticsData?.total}
            timePreset={timePreset}
            fromDate={fromDate}
            toDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
            shipmentFilter={shipmentFilter}
            onShipmentFilterChange={handleShipmentFilterChange}
            printedFilter={printedFilter}
            onPrintedFilterChange={handlePrintedFilterChange}
            providerFilter={providerFilter}
            onProviderFilterChange={handleProviderFilterChange}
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

      <div className="p-content">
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
          onUpdateTelesales={handleUpdateTelesalesByOrder}
          onUpdateShipping={openUpdateShippingModal}
          selectedOrders={selectedOrders}
          onToggleSelect={toggleSelectOrder}
          onToggleSelectAll={toggleSelectAll}
        />
      </div>

      <div className="p-content !pt-10 mt-10 border-t border-line hidden">
        <div className="border border-line rounded-md p-4 w-full space-y-3">
          <label className="block">
            <div className="border border-dashed border-line rounded-df p-4 text-center cursor-pointer hover:bg-gray-50 min-h-[150px] flex items-center justify-center">
              <p className="text-sm text-gray-500">
                {file ? file.name : "Click to select Excel file (.xlsx, .xls)"}
              </p>
            </div>
            <input
              type="file"
              accept=".xlsx,.xls"
              hidden
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>

          <button
            onClick={handleUpload}
            disabled={!file}
            className="w-full py-2 font-bold text-[0.75rem] rounded-df bg-primary text-white hover:bg-primary-hover disabled:opacity-50"
          >
            Upload & Process
          </button>
        </div>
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

      <UpdateOrderShippingModal
        open={isUpdateShippingModalOpen}
        orderId={updateShippingOrderId}
        orderNumber={updateShippingOrderNumber}
        order={updateShippingOrder}
        configs={updateShippingConfigs}
        loadingConfigs={updateShippingConfigsLoading}
        onClose={closeUpdateShippingModal}
        onSuccess={handleSubmitShipment}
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
          "z-[103] fixed bottom-0 p-content flex gap-2",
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
              "w-12 h-12 rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-100 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
            )}
          >
            {printingLabels ? (
              <LuLoader size={20} className="animate-spin" />
            ) : (
              <TbPrinter size={20} />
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
        {/* Fixed Print Label Button - Icon Circle with Tooltip */}
        <div className="relative group">
          <button
            type="button"
            onClick={handleCreateManualVatInvoices}
            disabled={selectedOrders.size === 0}
            className={clsx(
              "w-12 h-12 rounded-full bg-primary text-white hover:bg-primary-dark disabled:opacity-100 disabled:cursor-not-allowed transition-all flex items-center justify-center shadow-lg",
              "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
            )}
          >
            {printingLabels ? (
              <LuLoader size={20} className="animate-spin" />
            ) : (
              <TbFileInvoice size={20} />
            )}
          </button>

          {/* Tooltip on hover */}
          {!printingLabels && (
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
  onUpdateTelesales: (order: Order) => void
  onUpdateShipping: (order: Order) => void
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
  onUpdateTelesales,
  onUpdateShipping,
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
              onClick={() => onUpdateTelesales(row)}
              title="Cập nhật telesales"
              variant="primary"
              icon={<TbClipboardCheck size={16} />}
            />

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onShip(row)}
              title="Gửi vận đơn"
              variant="primary"
              icon={<TbTruckDelivery size={16} />}
            />

            {/* <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<Trash2 size={14} />}
            /> */}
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
        className: "w-[180px] min-w-[180px] max-w-[180px]",
        render: (_: any, row: Order) => {
          // Ưu tiên currentShipment, fallback sang lastShipment
          const shipment = row.currentShipment || row.lastShipment

          return (
            <div className="flex justify-between gap-3 items-center">
              <div className="">
                {shipment && (
                  <>
                    <div className="text-[0.725rem] font-semibold tracking-normal truncate leading-6">{shipment.trackingNumber}</div>

                    {shipment.printedAt ? (
                      <div className="text-[0.65rem] text-green-700">
                        Đã in lúc {formatDate(shipment.printedAt, "HH:mm dd/MM/yyyy")}
                      </div>
                    ) : (
                      <div className="text-[0.65rem] text-amber-700">Chưa in vận đơn</div>
                    )}
                    {row.vatInvoicedAt && (
                      <div className="mt-1 text-[0.65rem] text-green-700">
                        Đã xuất hóa đơn lúc {formatDate(row.vatInvoicedAt, "HH:mm dd/MM/yyyy")}
                      </div>
                    )}
                  </>
                )}
              </div>
              {shipment && (
                <div className="min-w-max">
                  <SingleIconButton
                    tabIndex={-1}
                    onClick={() => onUpdateShipping(row)}
                    title="Cập nhật vận chuyển"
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
    [onDelete, onShip, onViewHistory, onUpdateTelesales, onUpdateShipping, selectedOrders, onToggleSelect, allSelected, onToggleSelectAll],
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
      containerClassName={'2xl:!max-h-[60vh] 3xl:!max-h-[60vh] max-h-[50vh]'}
    />
  )
})
