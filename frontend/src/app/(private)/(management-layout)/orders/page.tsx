// src/app/(management)/columns/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getAllOrders, GetAllOrdersParams, Order, updateOrderStatus } from "@/features/orders"
import { ORDERS_KEY } from "@/lib/constants"
import { formatDate, formatViCurrency, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react"
import { createPortal } from "react-dom"
import {
  LuColumns3 as Columns3,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuChevronDown,
} from "react-icons/lu"
import OrderModalForm from "./components/OrderModalForm"
import { OrderStatus, ORDER_STATUS_CONFIG } from "@/features/orders"
import clsx from "clsx"
import { useTablePagination } from "@/hooks/useTablePagination"

// StatusDropdownCell Component
interface StatusDropdownCellProps {
  order: Order
  onStatusUpdate?: (order: Order, status: string) => void
}

function StatusDropdownCell({ order, onStatusUpdate }: StatusDropdownCellProps) {
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState({ top: 0, right: 0 })

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current?.contains(event.target as Node) ||
        dropdownRef.current?.contains(event.target as Node)
      ) {
        return
      }
      setOpen(false)
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open])

  useEffect(() => {
    if (open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      setPosition({
        top: rect.bottom + window.scrollY + 4,
        right: window.innerWidth - rect.right + window.scrollX,
      })
    }
  }, [open])

  const currentStatusConfig =
    ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
  const allStatuses = Object.values(OrderStatus)

  const handleStatusClick = (status: string) => {
    if (onStatusUpdate && status !== order.orderStatus) {
      onStatusUpdate(order, status)
    }
    setOpen(false)
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        className={clsx(
          "inline-flex items-center gap-1 px-2 py-1 rounded text-sm font-medium cursor-pointer hover:opacity-80 transition-all",
          currentStatusConfig?.color || "bg-gray-100 text-gray-700",
        )}
      >
        {currentStatusConfig?.icon && <span>{currentStatusConfig.icon}</span>}
        <span>{currentStatusConfig?.label || order.orderStatus}</span>
        <LuChevronDown size={14} />
      </button>

      {open &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed z-[9999] py-1 bg-white border border-line rounded-md shadow min-w-fit max-w-fit grid grid-cols-2 gap-2"
            style={{
              top: `${position.top}px`,
              right: `${position.right}px`,
            }}
          >
            {allStatuses.map((status) => {
              const config = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => handleStatusClick(status)}
                  className={clsx(
                    "w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors whitespace-nowrap",
                    order.orderStatus === status && "bg-slate-50 font-medium",
                  )}
                >
                  <span className="flex items-center gap-2">
                    {config?.icon && <span>{config.icon}</span>}
                    <span>{config?.label || status}</span>
                  </span>
                </button>
              )
            })}
          </div>,
          document.body,
        )}
    </>
  )
}

// StatusTabs Component with overflow handling
interface StatusTabsProps {
  selectedStatus: string | null
  onStatusChange: (status: string | null) => void
}

function StatusTabs({ selectedStatus, onStatusChange }: StatusTabsProps) {
  const [showMore, setShowMore] = useState(false)
  const [overflowCount, setOverflowCount] = useState(0)
  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const moreButtonRef = useRef<HTMLDivElement>(null)

  const allTabs = useMemo(() => {
    return [
      { value: null, label: "Tất cả" },
      ...Object.values(OrderStatus).map((status) => {
        const config = ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]
        return { value: status, label: config?.label || status }
      }),
    ]
  }, [])

  // Calculate overflow
  useEffect(() => {
    const checkOverflow = () => {
      const container = tabsContainerRef.current
      if (!container) return

      const containerWidth = container.offsetWidth
      let totalWidth = 0
      let count = allTabs.length

      for (let i = 0; i < tabsRef.current.length; i++) {
        const tab = tabsRef.current[i]
        if (tab) {
          totalWidth += tab.offsetWidth + 12 // 12 for gap-3
          if (totalWidth > containerWidth) {
            count = i
            break
          }
        }
      }

      // Reserve space for "More" button if needed
      const moreButtonWidth = 80 // Approximate width of "More" button
      if (count < allTabs.length) {
        // Check if we can fit one more tab or need to show more button
        const nextTab = tabsRef.current[count]
        if (nextTab && totalWidth + nextTab.offsetWidth + moreButtonWidth > containerWidth) {
          count--
        }
      }

      setOverflowCount(Math.max(0, allTabs.length - count))
    }

    checkOverflow()
    window.addEventListener("resize", checkOverflow)
    return () => window.removeEventListener("resize", checkOverflow)
  }, [allTabs.length])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        moreButtonRef.current &&
        !moreButtonRef.current.contains(event.target as Node) &&
        showMore
      ) {
        setShowMore(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [showMore])

  const visibleTabs = overflowCount > 0 ? allTabs.slice(0, -overflowCount) : allTabs
  const overflowTabs = overflowCount > 0 ? allTabs.slice(-overflowCount) : []

  return (
    <div className="pt-4 pb-3 border-b border-line bg-white px-content">
      <div className="flex gap-2 items-center flex-wrap" ref={tabsContainerRef}>
        {visibleTabs.map((tab, index) => (
          <button
            key={tab.value || "all"}
            ref={(el) => {
              tabsRef.current[index] = el
            }}
            onClick={() => onStatusChange(tab.value)}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              selectedStatus === tab.value
                ? "bg-blue-800 text-white shadow shadow-blue-700/20 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-700/30"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 active:bg-slate-300",
            )}
          >
            <span className="align-middle">{tab.label}</span>
          </button>
        ))}

        {overflowCount > 0 && (
          <div className="relative" ref={moreButtonRef}>
            <button
              onClick={() => setShowMore(!showMore)}
              className={clsx(
                "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
                "font-semibold text-[0.75rem] tracking-[-0.01em]",
                showMore
                  ? "bg-blue-700 text-white shadow shadow-blue-700/20 hover:bg-blue-700"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 active:bg-slate-300",
              )}
            >
              <span className="align-middle flex items-center gap-1.5">
                Thêm
                <LuChevronDown
                  size={16}
                  className={clsx("transition-transform duration-200", showMore && "rotate-180")}
                />
              </span>
            </button>

            {showMore && (
              <div className="absolute right-0 top-full mt-2 bg-white border border-line rounded-xl shadow-xl z-50 min-w-[200px] overflow-hidden">
                {overflowTabs.map((tab) => (
                  <button
                    key={tab.value || "all"}
                    onClick={() => {
                      onStatusChange(tab.value)
                      setShowMore(false)
                    }}
                    className={clsx(
                      "w-full text-left px-4 py-2.5 cursor-pointer transition-all duration-150 whitespace-nowrap",
                      "font-medium text-sm",
                      selectedStatus === tab.value
                        ? "bg-blue-50 text-blue-700 border-l-3 border-blue-600"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-900",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function OrdersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<Order | undefined>(undefined)

  // Selected status tab
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null)

  // Search filters
  const [search, setSearch] = useState<string>("")

  // Pagination
  const { page, limit, setPage, setLimit } = useTablePagination(1, 100)

  // Build query params
  const queryParams: GetAllOrdersParams = useMemo(() => {
    const params: GetAllOrdersParams = { page, limit }
    if (selectedStatus) params.status = selectedStatus
    if (search) params.search = search
    return params
  }, [selectedStatus, search, page, limit])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [ORDERS_KEY, queryParams],
    queryFn: () => getAllOrders(queryParams),
    ...queryClientParams,
  })

  const handleUpdate = useCallback((order: Order) => {
    setSelected(order)
    setIsModalOpen(true)
  }, [])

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

  const handleClose = useCallback(() => {
    setIsModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  const handleStatusChange = (status: string | null) => {
    setSelectedStatus(status)
    setPage(1) // Reset to first page when changing status
  }

  const handleStatusUpdate = useCallback(
    async (order: Order, newStatus: string) => {
      try {
        await updateOrderStatus(order.id, newStatus as any)
        showToast({
          status: "success",
          title: "Cập nhật trạng thái thành công",
        })
        refetch()
      } catch (e: any) {
        showToast({
          status: "failed",
          title: e?.message || "Cập nhật thất bại",
        })
      }
    },
    [refetch],
  )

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
          },
        },
      ],
    })
  }, [setHeaderSectionPage, refetch])

  return (
    <section>
      {/* Tabs for status filtering */}
      <StatusTabs selectedStatus={selectedStatus} onStatusChange={handleStatusChange} />

      <div className="p-content">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-center flex-wrap">
          <SearchInput
            className="w-[400px]"
            placeholder="Tìm theo số đơn, mã đơn ngoài hoặc tên nhân viên…"
            onChange={(value) => setSearch(value)}
            onSubmit={() => {
              setPage(1)
              refetch()
            }}
            debounceDelay={300}
          />
        </div>
        <OrderTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          setLimit={setLimit}
          onChangePage={handleChangePage}
          onStatusUpdate={handleStatusUpdate}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selected ? `Chi tiết đơn hàng #${selected.orderNumber}` : "Chi tiết đơn hàng"}
      >
        <OrderModalForm
          order={selected}
          onClose={() => setIsModalOpen(false)}
        />
      </Modal>
    </section>
  )
}

interface OrderTableProps {
  loading: boolean
  columnsData: Order[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (order: Order) => void
  onDelete: (order: Order) => void
  setLimit: (limit: number) => void
  onChangePage: (page: number) => void
  onStatusUpdate?: (order: Order, status: string) => void
}

const OrderTable = React.memo(function OrderTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  setLimit,
  onChangePage,
  onStatusUpdate,
}: OrderTableProps) {
  const columns: DataColumn<Order>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[90px] min-w-[90px] max-w-[90px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-1">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onUpdate(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<PencilLine size={14} />}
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
        render: (_: any, row: Order) => (
          <div className="">
            {row.orderNumber} - {row.externalOrderId}
          </div>
        ),
      },
      {
        key: "creator",
        label: "Người tạo",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => {
          return <div className="">{row.creator?.fullName}</div>
        },
      },
      {
        key: "customer",
        label: "Khách hàng",
        className: "w-[150px] min-w-[150px] max-w-[150px] truncate",
        render: (_: any, row: Order) => <div className="">{row.customer?.name}</div>,
      },
      {
        key: "totalAmount",
        label: "Tổng tiền",
        className: "w-[120px] min-w-[120px] max-w-[120px] truncate",
        render: (_: any, row: Order) => {
          return <div>{formatViCurrency(row.totalAmount)}</div>
        },
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "w-[130px] min-w-[130px] max-w-[130px]",
        render: (_: any, row: Order) => <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
      },

      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[130px] min-w-[130px] max-w-[130px]",
        render: (_: any, row: Order) => <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>,
      },
      {
        key: "statusUpdatedAt",
        label: "Cập nhật trạng thái",
        className: "w-[130px] min-w-[130px] max-w-[130px]",
        render: (_: any, row: Order) => {
          if (!row.statusUpdatedAt) return <div className="text-slate-400">-</div>
          return <div>{formatDate(row.statusUpdatedAt, "HH:mm dd/MM/yyyy")}</div>
        },
      },
      {
        key: "orderStatus",
        label: "Trạng thái đơn hàng",
        className: "w-[130px] min-w-[130px] max-w-[130px] truncate",
        render: (_: any, row: Order) => {
          return <StatusDropdownCell order={row} onStatusUpdate={onStatusUpdate} />
        },
      },
    ],
    [onUpdate, onDelete, onStatusUpdate],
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
