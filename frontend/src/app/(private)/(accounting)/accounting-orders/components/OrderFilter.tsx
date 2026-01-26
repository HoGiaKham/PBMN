"use client"

import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import TimeFilter from "@/components/common/TimeFilter"
import { useCallback, useMemo } from "react"
import {
  ORDER_STATUS_CONFIG,
  OrderStatus,
  SHIPPING_PROVIDER_COLORS,
  ShippingProvider,
  ShippingProviderNameMap,
} from "@/lib/shared/enums"
import type { TimePreset } from "@/components/common/TimeFilter.types"
import type { OrderStatisticsItem, GetAllOrdersParams } from "@/features/orders"
import { useProductsQuery } from "@/features/products"
import type { Product } from "@/features/products"
import { useQuery } from "@tanstack/react-query"
import { TELESALES_FLOW_ASSIGNMENT_KEY } from "@/lib/constants/query-key"
import { getTelesalesFlowAssignments } from "@/features/telesales/services"
import { queryClientParams } from "@/lib/server"
import { formatLocalDateTime } from "@/lib/server/formatDate"

interface OrderFilterProps {
  // Status filter
  statistics?: OrderStatisticsItem[]
  total?: number

  // Filters from useFilterStorage
  filters: Omit<GetAllOrdersParams, "page" | "limit"> & { timePreset?: TimePreset }
  onFilterChange: (updates: Partial<GetAllOrdersParams & { timePreset?: TimePreset }>) => void
  onSearchSubmit: () => void
}

export default function OrderFilter({
  statistics = [],
  total = 0,
  filters,
  onFilterChange,
  onSearchSubmit,
}: OrderFilterProps) {
  const { data: flowData } = useQuery({
    queryKey: [TELESALES_FLOW_ASSIGNMENT_KEY],
    queryFn: () => getTelesalesFlowAssignments(),
    ...queryClientParams,
    staleTime: 5000,
  })

  const { data: productsData } = useProductsQuery({ page: 1, limit: 1000, isActive: true })

  // Extract UI-specific values from filters
  const selectedStatus = filters.status ?? null
  const timePreset = (filters.timePreset ?? "today") as TimePreset
  const fromDate = filters.fromDate ? new Date(filters.fromDate) : null
  const toDate = filters.toDate ? new Date(filters.toDate) : null
  const customerSearch = filters.customerSearch ?? ""
  const orderSearch = filters.orderSearch ?? ""
  const shipmentSearch = filters.shipmentSearch ?? ""

  // Convert boolean filters to UI format ("all" | "has_..." | "no_...")
  const shipmentFilter: "all" | "has_shipment" | "no_shipment" =
    filters.hasShipment === undefined ? "all" : filters.hasShipment ? "has_shipment" : "no_shipment"

  const providerFilter: ShippingProvider | "all" =
    (filters.shippingProvider as ShippingProvider | undefined) ?? "all"

  const printedFilter: "all" | "printed" | "not_printed" =
    filters.isPrinted === undefined ? "all" : filters.isPrinted ? "printed" : "not_printed"

  const invoiceFilter: "all" | "has_invoice" | "no_invoice" =
    filters.hasVatInvoice === undefined
      ? "all"
      : filters.hasVatInvoice
        ? "has_invoice"
        : "no_invoice"

  const manualInvoiceFilter: "all" | "manual_invoice" | "auto_invoice" =
    (filters as any).disableGenerateInvoice === undefined
      ? "all"
      : (filters as any).disableGenerateInvoice
        ? "manual_invoice"
        : "auto_invoice"

  const taxCodeFilter: "all" | "has_tax_code" | "no_tax_code" =
    filters.hasTaxCode === undefined ? "all" : filters.hasTaxCode ? "has_tax_code" : "no_tax_code"

  const selectedProductId = filters.productId ?? null

  // Handler functions
  const handleCustomerSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  const handleOrderSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  const handleShipmentSearchSubmit = useCallback(() => {
    onSearchSubmit()
  }, [onSearchSubmit])

  const handleStatusChange = useCallback(
    (status: string | null) => {
      onFilterChange({ status: status ?? undefined })
    },
    [onFilterChange],
  )

  const handleTimeRangeChange = useCallback(
    (preset: TimePreset, from: Date | null, to: Date | null) => {
      onFilterChange({
        timePreset: preset,
        fromDate: from ? formatLocalDateTime(from) : undefined,
        toDate: to ? formatLocalDateTime(to) : undefined,
      })
    },
    [onFilterChange],
  )

  const handleShipmentFilterChange = useCallback(
    (filter: "all" | "has_shipment" | "no_shipment") => {
      const hasShipment = filter === "all" ? undefined : filter === "has_shipment"
      onFilterChange({ hasShipment })
    },
    [onFilterChange],
  )

  const handleProviderFilterChange = useCallback(
    (provider: ShippingProvider | "all") => {
      onFilterChange({ shippingProvider: provider === "all" ? undefined : provider })
    },
    [onFilterChange],
  )

  const handlePrintedFilterChange = useCallback(
    (filter: "all" | "printed" | "not_printed") => {
      const isPrinted = filter === "all" ? undefined : filter === "printed"
      onFilterChange({ isPrinted })
    },
    [onFilterChange],
  )

  const handleInvoiceFilterChange = useCallback(
    (filter: "all" | "has_invoice" | "no_invoice") => {
      const hasVatInvoice = filter === "all" ? undefined : filter === "has_invoice"
      onFilterChange({ hasVatInvoice })
    },
    [onFilterChange],
  )

  const handleManualInvoiceFilterChange = useCallback(
    (filter: "all" | "manual_invoice" | "auto_invoice") => {
      const disableGenerateInvoice = filter === "all" ? undefined : filter === "manual_invoice"
      onFilterChange({ disableGenerateInvoice } as any)
    },
    [onFilterChange],
  )

  const handleTaxCodeFilterChange = useCallback(
    (filter: "all" | "has_tax_code" | "no_tax_code") => {
      const hasTaxCode = filter === "all" ? undefined : filter === "has_tax_code"
      onFilterChange({ hasTaxCode })
    },
    [onFilterChange],
  )

  const handleProductChange = useCallback(
    (productId: string | null) => {
      onFilterChange({ productId: productId ?? undefined } as any)
    },
    [onFilterChange],
  )

  const handleCustomerSearchChange = useCallback(
    (value: string) => {
      onFilterChange({ customerSearch: value || undefined })
    },
    [onFilterChange],
  )

  const handleOrderSearchChange = useCallback(
    (value: string) => {
      onFilterChange({ orderSearch: value || undefined })
    },
    [onFilterChange],
  )

  const handleShipmentSearchChange = useCallback(
    (value: string) => {
      onFilterChange({ shipmentSearch: value || undefined })
    },
    [onFilterChange],
  )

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

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-2 items-center">
        {/* Tìm kiếm theo khách hàng */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo tên khách hàng hoặc số điện thoại"
            defaultValue={customerSearch}
            onChange={handleCustomerSearchChange}
            onSubmit={handleCustomerSearchSubmit}
            debounceDelay={300}
          />
        </div>

        {/* Tìm kiếm theo đơn hàng */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo mã đơn hàng, mã đơn ngoài hoặc người tạo đơn"
            defaultValue={orderSearch}
            onChange={handleOrderSearchChange}
            onSubmit={handleOrderSearchSubmit}
            debounceDelay={300}
          />
        </div>

        {/* Tìm kiếm theo vận đơn */}
        <div>
          <SearchInput
            className="w-full"
            placeholder="Tìm theo mã vận đơn"
            defaultValue={shipmentSearch}
            onChange={handleShipmentSearchChange}
            onSubmit={handleShipmentSearchSubmit}
            debounceDelay={300}
          />
        </div>
        {/* Status Dropdown */}
        <div>
          <DefaultSelectDropdown
            label="Đơn hàng"
            options={statusOptions}
            value={selectedStatus}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) => handleStatusChange(opt?.value)}
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[200px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>
        {/* Time Filter */}
        <div>
          <TimeFilter
            selectedPreset={timePreset}
            selectedFromDate={fromDate}
            selectedToDate={toDate}
            onTimeRangeChange={handleTimeRangeChange}
            position="right"
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto !text-xs"
          />
        </div>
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
              handleShipmentFilterChange(opt?.value as "all" | "has_shipment" | "no_shipment")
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
              handlePrintedFilterChange(opt?.value as "all" | "printed" | "not_printed")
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
              handleInvoiceFilterChange(opt?.value as "all" | "has_invoice" | "no_invoice")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[150px]"
            optionTextClassName="!text-xs"
            labelClassName="!py-2 !px-3 !text-xs"
            usePortal={true}
          />
        </div>

        {/* Manual Invoice Filter Dropdown */}
        <div>
          <DefaultSelectDropdown
            options={[
              { value: "all", label: "Tất cả" },
              { value: "manual_invoice", label: "Cần xuất hóa đơn" },
              { value: "auto_invoice", label: "Tự động tạo hóa đơn" },
            ]}
            value={manualInvoiceFilter}
            label="Loại xuất hóa đơn"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) =>
              handleManualInvoiceFilterChange(opt?.value as "all" | "manual_invoice" | "auto_invoice")
            }
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[180px]"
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
              handleTaxCodeFilterChange(opt?.value as "all" | "has_tax_code" | "no_tax_code")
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
            onChange={(opt) => handleProviderFilterChange(opt?.value as ShippingProvider | "all")}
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
            value={selectedProductId}
            label="Sản phẩm"
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            onChange={(opt) => handleProductChange(opt?.value)}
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
    </div>
  )
}
