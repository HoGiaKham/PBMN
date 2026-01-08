// src/app/(management-layout)/products/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import StatusBadge from "@/components/common/StatusBadge"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import type { GetAllProductsParams, Product } from "@/features/products"
import { deleteProduct, getAllProductCategories, getAllProducts } from "@/features/products"
import { useTablePagination } from "@/hooks/useTablePagination"
import { PRODUCT_CATEGORIES_KEY, PRODUCTS_KEY } from "@/lib/constants"
import { formatDate, formatViCurrency, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import type { Route } from "next"
import { useRouter } from "next/navigation"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuCirclePlus as CirclePlus,
  LuEye,
  LuTrash2,
  LuPackage as Package,
  LuRotateCcw as RotateCcw
} from "react-icons/lu"

export default function ProductsPage() {
  const router = useRouter()
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState<string>("")
  const { page, setPage, limit, setLimit } = useTablePagination(1, 20)

  // Fetch categories for filter
  const { data: categoriesData } = useQuery({
    queryKey: [PRODUCT_CATEGORIES_KEY],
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
    queryKey: [PRODUCTS_KEY, queryParams],
    queryFn: () => getAllProducts(queryParams),
    ...queryClientParams,
  })

  const handleCreate = useCallback(() => {
    router.push("/products/create" as Route)
  }, [router])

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

  const handleViewProduct = useCallback(
    (product: Product) => {
      router.push(`/products/${product.id}` as Route)
    },
    [router],
  )

  const handleCategoryChange = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId)
    setPage(1)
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
      {/* <CategoryTabs
        selectedCategoryId={selectedCategoryId}
        onCategoryChange={handleCategoryChange}
        categories={categories}
      /> */}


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
          <div className="w-[320px]">
            <DefaultSelectDropdown
              options={categories.map((category) => ({
                value: category.id,
                label: category.name,
              }))}
              value={selectedCategoryId}
              onChange={(value) => handleCategoryChange(value?.value)}
              getLabel={(option) => option.label}
              getValue={(option) => option.value}
              label="Danh mục"
            />
          </div>
        </div>
        <ProductTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onChangePage={setPage}
          onDelete={handleDelete}
          onView={handleViewProduct}
          onChangeLimit={setLimit}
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
  onDelete: (product: Product) => void
  onChangePage: (page: number) => void
  onChangeLimit: (limit: number) => void
  onView: (product: Product) => void
}

const ProductTable = React.memo(function ProductTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onDelete,
  onChangePage,
  onChangeLimit,
  onView,
}: ProductTableProps) {
  const columns: DataColumn<Product>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[100px] min-w-[100px] max-w-[100px] whitespace-nowrap text-center",
        render: (_: any, row: Product) => (
          <div className="justify-center flex items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onView(row)}
              title="Xem"
              variant="primary"
              icon={<LuEye size={14} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onDelete(row)}
              title="Xoá"
              variant="danger"
              icon={<LuTrash2 size={14} />}
            />
          </div>
        ),
      },
      {
        key: "name",
        field: "name",
        label: "Tên sản phẩm",
        className: "w-[300px] min-w-[300px] max-w-[300px]",
        render: (_: any, row: Product) => (
          <div className="max-w-[220px]">
            <button
              onClick={() => onView(row)}
              className="text-left text-blue-800 hover:text-blue-900 hover:underline truncate max-w-[220px]"
            >
              <span className="italic font-semibold text-red-800">{row.code || 'Mã sản phẩm'}</span> - {row.name}
            </button>
            <p>

            </p>
          </div>
        ),
      },
      {
        key: "category",
        label: "Danh mục",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Product) => <div>{row.category?.name || "-"}</div>,
      },
      {
        key: "quantity",
        label: "Số lượng",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-right",
        render: (_: any, row: Product) => <div className="text-right">{row.quantity}</div>,
      },
      {
        key: "price",
        label: "Giá",
        className: "w-[150px] min-w-[150px] max-w-[150px] text-right",
        render: (_: any, row: Product) => (
          <div className="font-medium text-right">
            {formatViCurrency(row.price)}
          </div>
        ),
      },
      {
        key: "taxName",
        label: "Tên theo thuế",
        className: "w-[250px] min-w-[250px] max-w-[250px] truncate",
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
    [onDelete, onView],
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
      setLimit={onChangeLimit}
    />
  )
})
