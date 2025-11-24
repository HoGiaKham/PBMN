// src/app/(management-layout)/customers/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import {
  getAllCustomers,
  GetAllCustomersParams,
  Customer,
  CustomerSource,
  CUSTOMER_SOURCE_CONFIG,
  CUSTOMER_TYPE_CONFIG,
  CUSTOMER_STATUS_CONFIG,
  deleteCustomer,
} from "@/features/customers"
import { formatDate, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react"
import {
  LuUsers as Users,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuChevronDown,
} from "react-icons/lu"
import CustomerModalForm from "./components/CustomerModalForm"
import clsx from "clsx"
import StatusBadge from "@/components/common/StatusBadge"

// StatusTabs Component with overflow handling
interface StatusTabsProps {
  selectedSource: CustomerSource | null
  onSourceChange: (source: CustomerSource | null) => void
}

function SourceTabs({ selectedSource, onSourceChange }: StatusTabsProps) {
  const [showMore, setShowMore] = useState(false)
  const [overflowCount, setOverflowCount] = useState(0)
  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const moreButtonRef = useRef<HTMLDivElement>(null)

  const allTabs = useMemo(() => {
    return [
      { value: null, label: "Tất cả" },
      ...Object.values(CustomerSource).map((source) => {
        const config = CUSTOMER_SOURCE_CONFIG[source as keyof typeof CUSTOMER_SOURCE_CONFIG]
        return { value: source, label: config?.label || source }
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
          totalWidth += tab.offsetWidth + 8 // 8 for gap-2
          if (totalWidth > containerWidth) {
            count = i
            break
          }
        }
      }

      const moreButtonWidth = 80
      if (count < allTabs.length) {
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
            key={tab.value ?? `tab-${index}`}
            ref={(el) => {
              tabsRef.current[index] = el
            }}
            onClick={() => onSourceChange(tab.value)}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              selectedSource === tab.value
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
                {overflowTabs.map((tab, index) => (
                  <button
                    key={tab.value ?? `overflow-tab-${index}`}
                    onClick={() => {
                      onSourceChange(tab.value)
                      setShowMore(false)
                    }}
                    className={clsx(
                      "w-full text-left px-4 py-2.5 cursor-pointer transition-all duration-150 whitespace-nowrap",
                      "font-medium text-sm",
                      selectedSource === tab.value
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

export default function CustomersPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selected, setSelected] = useState<Customer | undefined>(undefined)

  // Selected source tab
  const [selectedSource, setSelectedSource] = useState<CustomerSource | null>(null)

  // Search filters
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [hasMultiplePhones, setHasMultiplePhones] = useState<boolean>(false)

  // Pagination
  const [page, setPage] = useState(1)
  const limit = 20

  // Build query params
  const queryParams: GetAllCustomersParams = useMemo(() => {
    const params: GetAllCustomersParams = { page, limit }
    if (selectedSource) params.source = selectedSource
    if (searchQuery) params.search = searchQuery
    if (hasMultiplePhones) params.hasMultiplePhones = hasMultiplePhones
    return params
  }, [selectedSource, searchQuery, hasMultiplePhones, page, limit])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["customers", queryParams],
    queryFn: () => getAllCustomers(queryParams),
    ...queryClientParams,
  })

  const handleUpdate = useCallback((customer: Customer) => {
    setSelected(customer)
    setIsModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (customer: Customer) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa khách hàng "${customer.name}"?`)) {
        return
      }

      try {
        await deleteCustomer(customer.id)
        showToast({
          status: "success",
          title: "Xóa khách hàng thành công",
        })
        refetch()
      } catch (e: any) {
        showToast({
          status: "failed",
          title: e?.message || "Xóa thất bại",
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

  const handleSourceChange = (source: CustomerSource | null) => {
    setSelectedSource(source)
    setPage(1) // Reset to first page when changing source
  }

  const handleHasMultiplePhonesChange = (checked: boolean) => {
    setHasMultiplePhones(checked)
    setPage(1) // Reset to first page when changing filter
  }

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý khách hàng",
      subTitle: "Quản lý danh mục khách hàng",
      icon: <Users size={20} className="text-primary" />,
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
      {/* Tabs for source filtering */}
      <SourceTabs selectedSource={selectedSource} onSourceChange={handleSourceChange} />

      <div className="p-content">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-center flex-wrap">
          <SearchInput
            className="w-[320px]"
            placeholder="Tìm kiếm khách hàng…"
            onChange={(value) => {
              setSearchQuery(value)
              setPage(1)
            }}
            onSubmit={() => {
              setPage(1)
              refetch()
            }}
            debounceDelay={300}
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-line rounded-md cursor-pointer hover:bg-slate-50 transition-colors">
            <input
              type="checkbox"
              checked={hasMultiplePhones}
              onChange={(e) => handleHasMultiplePhonesChange(e.target.checked)}
              className="w-4 h-4 rounded border-line text-primary focus:ring-primary cursor-pointer"
            />
            <span className="text-sm font-medium text-slate-700">
              Có 2 số điện thoại trở lên
            </span>
          </label>
        </div>
        <CustomerTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={handleChangePage}
        />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={handleClose}
        title={selected ? `Chi tiết khách hàng: ${selected.name}` : "Chi tiết khách hàng"}
      >
        <CustomerModalForm
          customer={selected}
          onClose={() => setIsModalOpen(false)}
        />
      </Modal>
    </section>
  )
}

interface CustomerTableProps {
  loading: boolean
  columnsData: Customer[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (customer: Customer) => void
  onDelete: (customer: Customer) => void
  onChangePage: (page: number) => void
}

const CustomerTable = React.memo(function CustomerTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
}: CustomerTableProps) {
  const columns: DataColumn<Customer>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[110px] min-w-[110px] max-w-[110px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onUpdate(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<PencilLine size={16} />}
            />

            <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<Trash2 size={16} />}
            />
          </div>
        ),
      },
      {
        key: "name",
        field: "name",
        label: "Tên khách hàng",
        className: "w-[280px] min-w-[280px] max-w-[280px] truncate",
      },
      {
        key: "source",
        label: "Nguồn",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Customer) => {
          const config = CUSTOMER_SOURCE_CONFIG[row.source as keyof typeof CUSTOMER_SOURCE_CONFIG]
          return (
            <span
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium",
                config?.color || "bg-gray-50 text-gray-700 ring-1 ring-gray-200",
              )}
            >
              <span>{config?.label || row.source}</span>
            </span>
          )
        },
      },
      {
        key: "type",
        label: "Loại",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Customer) => {
          const config = CUSTOMER_TYPE_CONFIG[row.type as keyof typeof CUSTOMER_TYPE_CONFIG]
          return (
            <span
              className={clsx(
                "inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium",
                config?.color || "bg-gray-50 text-gray-700 ring-1 ring-gray-200",
              )}
            >
              <span>{config?.label || row.type}</span>
            </span>
          )
        },
      },
      {
        key: "status",
        label: "Trạng thái",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Customer) => {
          const config = CUSTOMER_STATUS_CONFIG[row.status as keyof typeof CUSTOMER_STATUS_CONFIG]
          return (
            <StatusBadge
              variant={row.status as any}
              label={config?.label || row.status}
            />
          )
        },
      },
      {
        key: "phones",
        label: "Số điện thoại",
        className: "w-[200px] min-w-[200px] max-w-[200px]",
        render: (_: any, row: Customer) => (
          <div>
            {row.phones && row.phones.length > 0
              ? row.phones.map((phone) => phone.national).join(", ")
              : "-"}
          </div>
        ),
      },
      {
        key: "email",
        label: "Email",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: Customer) => <div>{row.email || "-"}</div>,
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: Customer) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: Customer) => (
          <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete],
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
    />
  )
})
