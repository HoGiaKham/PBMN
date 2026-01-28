"use client"

import React from "react"
import ConversationOrdersList from "@/components/common/chat/conversation-sidebar-info/ConversationOrdersList"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { BaseTextInput } from "@/components/common/form"
import TimeFilter from "@/components/common/TimeFilter"
import Modal from "@/components/common/modal/Modal"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import type {
  GetAllOrdersParams,
  Order,
  OrderProductStatisticItem,
  OrderStatisticsItem,
} from "@/features/orders"
import { useProductsQuery, type Product } from "@/features/products"
import { getTelesalesFlowAssignments } from "@/features/telesales/services"
import { TELESALES_FLOW_ASSIGNMENT_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import {
  ORDER_STATUS_CONFIG,
  OrderStatus,
  ShippingProvider,
  ShippingProviderNameMap
} from "@/lib/shared/enums"
import { useQuery } from "@tanstack/react-query"
import { useCallback, useMemo, useState } from "react"
import { getOrderProductStatistics } from "@/features/orders/services/order.service"

interface OrderFilterProps {
  // Status filter
  selectedStatus: string | null
  onStatusChange: (status: string | null) => void
  statistics?: OrderStatisticsItem[]
  total?: number

  // Date filter
  timePreset: TimePreset
  fromDate: Date | null
  toDate: Date | null
  onTimeRangeChange: (preset: TimePreset, from: Date | null, to: Date | null) => void

  // Shipment filter
  shipmentFilter: "all" | "has_shipment" | "no_shipment"
  onShipmentFilterChange: (filter: "all" | "has_shipment" | "no_shipment") => void

  // Printed filter
  printedFilter: "all" | "printed" | "not_printed"
  onPrintedFilterChange: (filter: "all" | "printed" | "not_printed") => void

  // Invoice filter
  invoiceFilter: "all" | "has_invoice" | "no_invoice"
  onInvoiceFilterChange: (filter: "all" | "has_invoice" | "no_invoice") => void

  // Tax code filter
  taxCodeFilter: "all" | "has_tax_code" | "no_tax_code"
  onTaxCodeFilterChange: (filter: "all" | "has_tax_code" | "no_tax_code") => void

  // Provider filter
  providerFilter: ShippingProvider | "all"
  onProviderFilterChange: (provider: ShippingProvider | "all") => void

  // Product filter
  productId: string | null
  onProductChange: (productId: string | null) => void
  // Flow filter (Nguồn dữ liệu)
  flowId: string | null
  onFlowFilterChange: (flowId: string | null) => void
    // // Provider filter
  // productFilter: string | null
  // onProductFilterChange: (product: Product) => void

  onCustomerSearchChange: (value: string) => void
  onOrderSearchChange: (value: string) => void
  onShipmentSearchChange: (value: string) => void
  onSearchSubmit: () => void
  onClearFilters?: () => void
  // Orders list (for report context) - optional, mainly for ConversationOrdersList
  orders: Order[]
  // Query params hiện tại dùng cho /orders (để gọi API thống kê sản phẩm)
  orderQueryParams: GetAllOrdersParams
  // Trigger để mở modal thống kê từ bên ngoài (timestamp để đảm bảo mỗi lần click trigger một lần)
  triggerOpenProductReport?: number
}

export default function OrderFilter({
  statistics = [],
  total = 0,

  // Status
  selectedStatus,
  onStatusChange,

  // Date
  timePreset,
  fromDate,
  toDate,
  onTimeRangeChange,

  // Shipment
  shipmentFilter,
  onShipmentFilterChange,

  // Printed
  printedFilter,
  onPrintedFilterChange,

  // Invoice
  invoiceFilter,
  onInvoiceFilterChange,

  // Tax code
  taxCodeFilter,
  onTaxCodeFilterChange,

  // Provider
  providerFilter,
  onProviderFilterChange,

  // Product
  productId,
  onProductChange,
  // Flow
  flowId,
  onFlowFilterChange,

  // Search
  onCustomerSearchChange,
  onOrderSearchChange,
  onShipmentSearchChange,
  onSearchSubmit,
  onClearFilters,
  orders,
  orderQueryParams,
  triggerOpenProductReport,
}: OrderFilterProps) {
  const { data: flowData } = useQuery({
    queryKey: [TELESALES_FLOW_ASSIGNMENT_KEY],
    queryFn: () => getTelesalesFlowAssignments(),
    ...queryClientParams,
    staleTime: 5000,
  })

  const { data: productsData } = useProductsQuery({
    page: 1,
    limit: 1000,
    isActive: true,
  })

  // State & data cho popup thống kê sản phẩm
  const [showProductReport, setShowProductReport] = useState(false)
  const [productReport, setProductReport] = useState<OrderProductStatisticItem[]>([])
  const [productReportLoading, setProductReportLoading] = useState(false)
  const [productReportError, setProductReportError] = useState<string | null>(null)
  const [productReportSearch, setProductReportSearch] = useState("")
  const [productReportSort, setProductReportSort] = useState<"name-asc" | "name-desc" | "quantity-desc" | "quantity-asc" | null>(null)

  // Lắng nghe trigger từ bên ngoài để mở modal
  const prevTriggerRef = React.useRef<number>(0)
  React.useEffect(() => {
    // Chỉ trigger khi timestamp thay đổi (mỗi lần click sẽ có timestamp mới)
    if (
      triggerOpenProductReport !== undefined &&
      triggerOpenProductReport > 0 &&
      triggerOpenProductReport !== prevTriggerRef.current
    ) {
      const openModal = async () => {
        try {
          setShowProductReport(true)
          setProductReportLoading(true)
          setProductReportError(null)
          setProductReportSearch("") // Reset search khi mở modal
          setProductReportSort(null) // Reset sort khi mở modal
          const stats = await getOrderProductStatistics(orderQueryParams)
          setProductReport(stats || [])
        } catch (e: any) {
          setProductReportError(
            e?.message || "Không thể tải dữ liệu thống kê sản phẩm. Vui lòng thử lại.",
          )
          setProductReport([])
        } finally {
          setProductReportLoading(false)
        }
      }
      openModal()
      prevTriggerRef.current = triggerOpenProductReport
    }
  }, [triggerOpenProductReport, orderQueryParams])

  // Filter và sort productReport
  const filteredProductReport = useMemo(() => {
    // Lọc bỏ items có quantity = 0
    let validItems = productReport.filter((item) => item.quantity > 0)

    // Filter theo search text
    if (productReportSearch.trim()) {
      const searchLower = productReportSearch.toLowerCase().trim()
      validItems = validItems.filter(
        (item) =>
          (item.title && item.title.toLowerCase().includes(searchLower)) ||
          (item.subtitle && item.subtitle.toLowerCase().includes(searchLower)),
      )
    }

    // Sort
    if (productReportSort) {
      const sorted = [...validItems]
      switch (productReportSort) {
        case "name-asc":
          sorted.sort((a, b) => {
            const nameA = (a.title || "").toLowerCase()
            const nameB = (b.title || "").toLowerCase()
            return nameA.localeCompare(nameB, "vi")
          })
          return sorted
        case "name-desc":
          sorted.sort((a, b) => {
            const nameA = (a.title || "").toLowerCase()
            const nameB = (b.title || "").toLowerCase()
            return nameB.localeCompare(nameA, "vi")
          })
          return sorted
        case "quantity-desc":
          sorted.sort((a, b) => b.quantity - a.quantity)
          return sorted
        case "quantity-asc":
          sorted.sort((a, b) => a.quantity - b.quantity)
          return sorted
        default:
          return sorted
      }
    }

    return validItems
  }, [productReport, productReportSearch, productReportSort])

  const handleCustomerSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  const handleOrderSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  const handleShipmentSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  // Status dropdown options
  const statusOptions = useMemo(() => {
    const statisticsMap = new Map<string, number>()
    statistics.forEach((item) => {
      statisticsMap.set(item.status, item.count)
    })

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
  }, [statistics, total])

  // Product dropdown options
  const productOptions = useMemo(() => {
    const products = productsData?.data || []
    return [
      { value: null, label: "Tất cả sản phẩm" },
      ...products.map((product: Product) => ({
        value: product.id,
        label: `${product.name}${product.code ? ` (${product.code})` : ""}`,
      })),
    ]
  }, [productsData?.data])
  // Flow dropdown options
  const flowOptions = useMemo(() => {
    if (!flowData) return []
    return flowData.map((flow) => ({
      flowId: flow.id,
      flowName: flow.name,
    }))
  }, [flowData])

  // Helper functions for flow dropdown
  const getFlowLabel = (flow: { flowId: string; flowName: string }) => flow.flowName
  const getFlowValue = (flow: { flowId: string; flowName: string }) => flow.flowId

  // Get selected flow
  const selectedFlow = useMemo(() => {
    if (!flowId) return null
    return flowOptions.find((f) => f.flowId === flowId) || null
  }, [flowOptions, flowId])

  return (
    <div className="flex flex-col gap-2">
      {/* Hàng trên: 6 ô dropdown filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-2 items-center">
        {/* Tìm kiếm theo khách hàng */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo tên khách hàng hoặc số điện thoại"
            onChange={onCustomerSearchChange}
            onSubmit={handleCustomerSearchSubmit}
            debounceDelay={300}
          />
        </div>

        {/* Tìm kiếm theo đơn hàng */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo mã đơn hàng, mã đơn ngoài hoặc người tạo đơn"
            onChange={onOrderSearchChange}
            onSubmit={handleOrderSearchSubmit}
            debounceDelay={300}
          />
        </div>

        {/* Tìm kiếm theo vận đơn */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo mã vận đơn"
            onChange={onShipmentSearchChange}
            onSubmit={handleShipmentSearchSubmit}
            debounceDelay={300}
          />
        </div>

        {/* Clear Filters Button */}
        {onClearFilters && (
          <button
            onClick={onClearFilters}
            className="px-3 py-1.5 rounded border border-line bg-white hover:bg-gray-50 transition-colors text-xs text-gray-600 whitespace-nowrap h-[32px]"
          >
            Xóa bộ lọc
          </button>
        )}

         {/* Time Filter */}
         <div>
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={onTimeRangeChange}
            position="right"
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto !text-xs"
          />
        </div>
      </div>

      {/* Product report modal */}
      <Modal
        isOpen={showProductReport}
        onClose={() => {
          setShowProductReport(false)
          setProductReportSearch("") // Reset search khi đóng modal
          setProductReportSort(null) // Reset sort khi đóng modal
        }}
        title="Thống kê sản phẩm theo danh sách đơn hàng"
      >
        <div className="w-[60vw] max-w-5xl p-4 space-y-3">
          {productReportLoading && (
            <p className="text-sm text-slate-600">Đang tải dữ liệu thống kê sản phẩm...</p>
          )}

          {productReportError && (
            <p className="text-sm text-red-600">{productReportError}</p>
          )}

          {!productReportLoading && !productReportError && productReport.length === 0 && (
            <p className="text-sm text-slate-600">
              Không có dữ liệu sản phẩm trong danh sách đơn hàng hiện tại.
            </p>
          )}

          {!productReportLoading && !productReportError && productReport.length > 0 && (
            <div className="h-[60vh] flex flex-col border border-line rounded p-3">
              <div className="flex items-center justify-between mb-2 flex-shrink-0">
                <div className="flex items-center gap-4 text-[0.8rem] text-slate-600 font-medium">
                  <span>
                    Tổng số mặt hàng:{" "}
                    <span className="font-semibold text-slate-900">{filteredProductReport.length}</span>
                  </span>
                  <span>
                    Tổng số lượng:{" "}
                    <span className="font-semibold text-slate-900">
                      {filteredProductReport.reduce((sum, item) => sum + item.quantity, 0)}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <BaseTextInput
                    className="w-48 !h-[32px] text-xs"
                    placeholder="Tìm kiếm sản phẩm..."
                    value={productReportSearch}
                    onChange={setProductReportSearch}
                  />
                  <DefaultSelectDropdown<{ label: string; value: "name-asc" | "name-desc" | "quantity-desc" | "quantity-asc" }>
                    options={[
                      { label: "Sắp xếp A -> Z", value: "name-asc" },
                      { label: "Sắp xếp Z -> A", value: "name-desc" },
                      { label: "Số lượng giảm dần", value: "quantity-desc" },
                      { label: "Số lượng tăng dần", value: "quantity-asc" },
                    ]}
                    value={
                      productReportSort
                        ? {
                            label:
                              productReportSort === "name-asc"
                                ? "Sắp xếp A -> Z"
                                : productReportSort === "name-desc"
                                  ? "Sắp xếp Z -> A"
                                  : productReportSort === "quantity-desc"
                                    ? "Số lượng giảm dần"
                                    : "Số lượng tăng dần",
                            value: productReportSort,
                          }
                        : null
                    }
                    onChange={(option) => {
                      setProductReportSort(option?.value || null)
                    }}
                    getLabel={(option) => option.label}
                    getValue={(option) => option.value}
                    placeholder="Sắp xếp..."
                    className="w-48"
                    buttonClassName="!h-[32px] text-xs"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar overflow-x-hidden">
                {filteredProductReport.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">
                    Không tìm thấy sản phẩm nào phù hợp với từ khóa tìm kiếm.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1 pb-1">
                    {filteredProductReport.map((item, index) => (
                      <div
                        key={`${item.productId || "no-id"}-${item.title}-${item.subtitle || "no-subtitle"}-${index}`}
                        className="border border-slate-200 rounded-md p-3 bg-white flex items-center justify-between transition-all duration-150 ease-out hover:shadow-md hover:border-primary/60 hover:-translate-y-0.5"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-[0.8rem] font-semibold text-slate-900 line-clamp-2">
                            {index + 1}. {item.title}
                          </p>
                          {item.subtitle && (
                            <p className="text-[0.75rem] text-slate-500 mt-0.5 line-clamp-2">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                        <div className="ml-3 flex-shrink-0">
                          <span className="text-[0.8rem] font-bold text-slate-900">{item.quantity}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-2 items-center">
        {/* Status Dropdown */}
        <div>
          <DefaultSelectDropdown
            label="Đơn hàng"
            options={statusOptions}
            value={selectedStatus}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) => onStatusChange(opt?.value)}
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[200px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Nguồn dữ liệu (Flow) */}
        {flowOptions.length > 0 && (
          <div>
            <DefaultSelectDropdown
              label="Nguồn dữ liệu"
              options={flowOptions}
              value={selectedFlow ? getFlowValue(selectedFlow) : null}
              onChange={(flow) => onFlowFilterChange(flow ? flow.flowId : null)}
              getLabel={getFlowLabel}
              getValue={getFlowValue}
              placeholder="Chọn nguồn"
              allowClear
              buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
              labelTextClassName="!text-xs"
              dropdownClassName="!min-w-[200px]"
              optionTextClassName="!text-xs"
              labelClassName="!py-2 !px-3 !text-xs"
              usePortal={true}
            />
          </div>
        )}

        {/* Shipment Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={[
              { value: "all", label: "Tất cả" },
              { value: "has_shipment", label: "Đã vận đơn" },
              { value: "no_shipment", label: "Chưa vận đơn" },
            ]}
            value={shipmentFilter}
            label="Vận đơn"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) =>
              onShipmentFilterChange(opt?.value as "all" | "has_shipment" | "no_shipment")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[150px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Printed Filter Dropdown */}
        <div>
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
            onChange={(opt) =>
              onPrintedFilterChange(opt?.value as "all" | "printed" | "not_printed")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[150px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Invoice Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={[
              { value: "all", label: "Tất cả" },
              { value: "has_invoice", label: "Đã xuất hóa đơn" },
              { value: "no_invoice", label: "Chưa xuất hóa đơn" },
            ]}
            value={invoiceFilter}
            label="Trạng thái hóa đơn"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) =>
              onInvoiceFilterChange(opt?.value as "all" | "has_invoice" | "no_invoice")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[150px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Tax Code Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={[
              { value: "all", label: "Tất cả" },
              { value: "has_tax_code", label: "Có mã số thuế" },
              { value: "no_tax_code", label: "Không có mã số thuế" },
            ]}
            value={taxCodeFilter}
            label="Mã số thuế"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) =>
              onTaxCodeFilterChange(opt?.value as "all" | "has_tax_code" | "no_tax_code")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[150px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Provider Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={[
              { value: "all", label: "Tất cả" },
              {
                value: ShippingProvider.GHTK,
                label: ShippingProviderNameMap[ShippingProvider.GHTK],
              },
              {
                value: ShippingProvider.GHN,
                label: ShippingProviderNameMap[ShippingProvider.GHN],
              },
              {
                value: ShippingProvider.VIETTEL_POST,
                label: ShippingProviderNameMap[ShippingProvider.VIETTEL_POST],
              },
            ]}
            value={providerFilter}
            label="Đơn vị vận chuyển"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) => onProviderFilterChange(opt?.value as ShippingProvider | "all")}
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[180px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
            placeholder="Đơn vị vận chuyển"
          />
        </div>

        {/* Product Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={productOptions}
            value={productId}
            label="Sản phẩm"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) => onProductChange(opt?.value)}
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[200px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
            placeholder="Chọn sản phẩm"
          />
        </div>
      </div>

      {/* <DefaultSelectDropdown
						label="Nguồn"
						options={flowFilter}
						value={selectedStatus}
						getLabel={(opt) => opt.name}
						getValue={(opt) => opt.id}
						onChange={(opt) => }
						buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
						labelTextClassName="!text-xs"
						dropdownClassName="!min-w-[200px]"
						optionTextClassName="!text-xs"
						labelClassName="!py-2 !px-3 !text-xs"
						usePortal={true}
					/> */}
    </div>
  )
}
