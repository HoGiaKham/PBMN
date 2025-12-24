// src/app/(management-layout)/products/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import { getAllProducts, deleteProduct, getAllProductCategories } from "@/features/products"
import type { GetAllProductsParams, Product, ProductCategory } from "@/features/products"
import { formatDate, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useMemo, useState, useRef } from "react"
import {
  LuPackage as Package,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2,
  LuChevronDown,
  LuCirclePlus as CirclePlus,
  LuSettings,
  LuLayers,
} from "react-icons/lu"
import clsx from "clsx"
import StatusBadge from "@/components/common/StatusBadge"
import { useRouter } from "next/navigation"

// CategoryTabs Component with overflow handling
interface CategoryTabsProps {
  selectedCategoryId: string | null
  onCategoryChange: (categoryId: string | null) => void
  categories: ProductCategory[]
}

function CategoryTabs({ selectedCategoryId, onCategoryChange, categories }: CategoryTabsProps) {
  const [showMore, setShowMore] = useState(false)
  const [overflowCount, setOverflowCount] = useState(0)
  const tabsContainerRef = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([])
  const moreButtonRef = useRef<HTMLDivElement>(null)

  const allTabs = useMemo(() => {
    return [
      { value: null, label: "Tất cả" },
      ...categories.map((category) => ({
        value: category.id,
        label: category.name,
      })),
    ]
  }, [categories])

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
            onClick={() => onCategoryChange(tab.value)}
            className={clsx(
              "relative flex items-center px-5 py-1.5 cursor-pointer rounded-md transition-all duration-200 whitespace-nowrap",
              "font-semibold text-[0.75rem] tracking-[-0.01em]",
              selectedCategoryId === tab.value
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
                      onCategoryChange(tab.value)
                      setShowMore(false)
                    }}
                    className={clsx(
                      "w-full text-left px-4 py-2.5 cursor-pointer transition-all duration-150 whitespace-nowrap",
                      "font-medium text-sm",
                      selectedCategoryId === tab.value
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

export default function ProductsPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const router = useRouter()

  // Selected category tab
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)

  // Search filters
  const [searchQuery, setSearchQuery] = useState<string>("")

  // Pagination
  const [page, setPage] = useState(1)
  const limit = 20

  // Fetch categories for filter
  const { data: categoriesData } = useQuery({
    queryKey: ["product-categories-all"],
    queryFn: () => getAllProductCategories({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  const categories = useMemo(() => categoriesData?.data || [], [categoriesData])

  // Build query params
  const queryParams: GetAllProductsParams = useMemo(() => {
    const params: GetAllProductsParams = { page, limit }
    if (selectedCategoryId) params.categoryId = selectedCategoryId
    if (searchQuery) params.search = searchQuery
    return params
  }, [selectedCategoryId, searchQuery, page, limit])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["products", queryParams],
    queryFn: () => getAllProducts(queryParams),
    ...queryClientParams,
  })

  const handleCreate = useCallback(() => {
    router.push("/products/create")
  }, [router])

  const handleUpdate = useCallback(
    (product: Product) => {
      router.push(`/products/${product.id}/edit`)
    },
    [router],
  )

  const handleDelete = useCallback(
    async (product: Product) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${product.name}"?`)) {
        return
      }

      try {
        await deleteProduct(product.id)
        showToast({
          status: "success",
          title: "Xóa sản phẩm thành công",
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

  const handleManageVariants = useCallback(
    (product: Product) => {
      router.push(`/products/${product.id}`)
    },
    [router],
  )

  const handleManageAttributes = useCallback(
    (product: Product) => {
      router.push(`/products/${product.id}/attributes`)
    },
    [router],
  )

  const handleViewProduct = useCallback(
    (product: Product) => {
      router.push(`/products/${product.id}`)
    },
    [router],
  )

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  const handleCategoryChange = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId)
    setPage(1) // Reset to first page when changing category
  }

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý sản phẩm",
      subTitle: "Quản lý danh mục sản phẩm",
      icon: <Package className="text-primary" />,
      actions: [
        {
          icon: <RotateCcw size={16} />,
          variant: "outline",
          type: "reset",
          onClick: () => {
            refetch()
          },
        },
        {
          label: "Tạo sản phẩm",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
  }, [setHeaderSectionPage, refetch, handleCreate])

  return (
    <section>
      {/* Tabs for category filtering */}
      <CategoryTabs
        selectedCategoryId={selectedCategoryId}
        onCategoryChange={handleCategoryChange}
        categories={categories}
      />

      <div className="p-content">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-center flex-wrap">
          <SearchInput
            className="w-[320px]"
            placeholder="Tìm kiếm sản phẩm…"
            onChange={(value) => setSearchQuery(value)}
            onSubmit={() => {
              setPage(1)
              refetch()
            }}
            debounceDelay={300}
          />
        </div>
        <ProductTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onUpdate={handleUpdate}
          onDelete={handleDelete}
          onChangePage={handleChangePage}
          onManageVariants={handleManageVariants}
          onManageAttributes={handleManageAttributes}
          onView={handleViewProduct}
        />
      </div>
    </section>
  )
}

interface ProductTableProps {
  loading: boolean
  columnsData: Product[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (product: Product) => void
  onDelete: (product: Product) => void
  onChangePage: (page: number) => void
  onManageVariants: (product: Product) => void
  onManageAttributes: (product: Product) => void
  onView: (product: Product) => void
}

const ProductTable = React.memo(function ProductTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
  onManageVariants,
  onManageAttributes,
  onView,
}: ProductTableProps) {
  const columns: DataColumn<Product>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap text-center",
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
              onClick={() => onManageVariants(row)}
              title="Quản lý biến thể"
              variant="outline"
              icon={<LuLayers size={16} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onManageAttributes(row)}
              title="Quản lý thuộc tính"
              variant="outline"
              icon={<LuSettings size={16} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<LuTrash2 size={16} />}
            />
          </div>
        ),
      },
      {
        key: "name",
        field: "name",
        label: "Tên sản phẩm",
        className: "w-[250px] min-w-[250px] max-w-[250px] truncate",
        render: (_: any, row: Product) => (
          <button
            onClick={() => onView(row)}
            className="text-left text-blue-600 hover:text-blue-700 hover:underline truncate"
          >
            {row.name}
          </button>
        ),
      },
      {
        key: "category",
        label: "Danh mục",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Product) => <div>{row.category?.name || "-"}</div>,
      },
      {
        key: "quantity",
        label: "Số lượng",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-center",
        render: (_: any, row: Product) => <div className="text-center">{row.quantity}</div>,
      },
      {
        key: "price",
        label: "Giá",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Product) => (
          <div className="font-medium">
            {new Intl.NumberFormat("vi-VN", {
              style: "currency",
              currency: "VND",
            }).format(row.price)}
          </div>
        ),
      },
      {
        key: "taxName",
        label: "Tên theo thuế",
        className: "w-[400px] min-w-[400px] max-w-[400px] truncate",
        render: (_: any, row: Product) => <div>{row.taxName || "-"}</div>,
      },
      {
        key: "unit",
        label: "Đơn vị",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Product) => <div>{row.unit || "-"}</div>,
      },
      {
        key: "isActive",
        label: "Trạng thái",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Product) => (
          <StatusBadge
            variant={row.isActive ? "active" : "inactive"}
            label={row.isActive ? "Hoạt động" : "Tạm dừng"}
          />
        ),
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Product) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Product) => (
          <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
    ],
    [onUpdate, onDelete, onManageVariants, onManageAttributes, onView],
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
      size="compact"
    />
  )
})
