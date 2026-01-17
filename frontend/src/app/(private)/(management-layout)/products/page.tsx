// src/app/(management-layout)/products/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import StatusBadge from "@/components/common/StatusBadge"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import {
  deleteProduct,
  getAllProductCategories,
  getAllProducts,
  type Product
} from "@/features/products"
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
} from "react-icons/lu"
import ProductFilter from "./components/ProductFilter"
import { useFilterStorage, FILTER_STORAGE_KEYS } from "@/hooks/useFilterStorage"
import type { GetAllProductsParams } from "@/features/products"

export default function ProductsPage() {
  const router = useRouter()
  const { setHeaderSectionPage } = useManagementLayoutState()

  // Quản lý toàn bộ query params (filters, page, limit)
  const {
    filters,
    page,
    limit,
    queryParams,
    updateFilter,
    setPage,
    setLimit,
    resetFilters,
  } = useFilterStorage<GetAllProductsParams>({
    storageKey: FILTER_STORAGE_KEYS.PRODUCT,
    defaultFilters: {
      page: 1,
      limit: 20,
      search: "",
      categoryId: undefined,
      taxName: "",
      unit: "",
      isActive: undefined,
      outOfStock: false,
      fromDate: "",
      toDate: "",
    },
  })

  const { data: categoriesData } = useQuery({
    queryKey: [PRODUCT_CATEGORIES_KEY],
    queryFn: () => getAllProductCategories({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  const categories = useMemo(() => categoriesData?.data || [], [categoriesData])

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

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý sản phẩm",
      subTitle: "Quản lý danh mục sản phẩm",
      icon: <Package className="text-primary" />,
      actions: [
        {
          label: "Tạo sản phẩm",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
          variant: 'primary'
        },
      ],
    })
  }, [setHeaderSectionPage, handleCreate])

  return (
    <section className="pb-20">
      <div className="bg-white border-b border-gray-100">
        <div className="px-content pt-content pb-4">
          <ProductFilter
            filters={filters}
            onUpdate={updateFilter}
            onReset={resetFilters}
            categories={categories}
          />
        </div>
      </div>

      <div className="p-content mt-4">
        <ProductTable
          columnsData={data?.data || []}
          total={data?.total}
          page={page}
          limit={limit}
          loading={isLoading || isRefetching}
          onChangePage={setPage}
          onChangeLimit={setLimit}
          onDelete={handleDelete}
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
        className: "w-[400px] min-w-[400px] max-w-[400px]",
        render: (_: any, row: Product) => (
          <div className="max-w-full">
            <button
              onClick={() => onView(row)}
              className="text-left text-blue-800 hover:text-blue-900 hover:underline truncate max-w-full"
            >
              <span className="italic font-semibold text-red-800">{row.code || "N/A"}</span> -{" "}
              {row.name}
            </button>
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
          <div className="font-medium text-right">{formatViCurrency(row.price)}</div>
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