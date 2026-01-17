// src/app/(management-layout)/products/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import StatusBadge from "@/components/common/StatusBadge"
import { showToast } from "@/components/common/ToastMessage"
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
import React, { useCallback, useMemo, useState } from "react"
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

  // Quản lý toàn bộ query params (filters, page, limit)
  const {
    filters,
    updateFilters,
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
    overrideFilters: {
      page: 1,
      limit: 50,
    },
  })

  const { data: categoriesData } = useQuery({
    queryKey: [PRODUCT_CATEGORIES_KEY],
    queryFn: () => getAllProductCategories({ page: 1, limit: 1000 }),
    ...queryClientParams,
  })

  const categories = useMemo(() => categoriesData?.data || [], [categoriesData])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: [PRODUCTS_KEY, filters],
    queryFn: () => getAllProducts(filters),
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

  return (
    <section className="pb-20">
      {/* Header Section */}
      <div className="bg-white border-b border-gray-100 px-content pt-content pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="text-primary" size={24} />
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Quản lý sản phẩm</h1>
              <p className="text-sm text-gray-600">Quản lý danh mục sản phẩm</p>
            </div>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-md hover:bg-primary-dark transition-colors"
          >
            <CirclePlus size={19} />
            <span>Tạo sản phẩm</span>
          </button>
        </div>
      </div>

      <div className="bg-white border-b border-gray-100">
        <div className="px-content pt-content pb-4">
          <ProductFilter
            filters={filters}
            onUpdate={updateFilters}
            onReset={resetFilters}
            categories={categories}
          />
        </div>
      </div>

      <div className="p-content mt-4">
        <ProductTable
          columnsData={data?.data || []}
          total={data?.total}
          page={data?.page}
          limit={data?.limit}
          loading={isLoading || isRefetching}
          onChangePage={(newPage: number) => updateFilters({ page: newPage })}
          onChangeLimit={(newLimit: number) => updateFilters({ limit: newLimit })}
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