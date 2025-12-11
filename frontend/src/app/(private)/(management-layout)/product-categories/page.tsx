// src/app/(management-layout)/product-categories/page.tsx
"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable from "@/components/common/data-table/DataTable"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { useManagementLayoutState } from "@/context/ManagementLayoutContext"
import {
  getAllProductCategories,
  type GetAllProductCategoriesParams,
  type ProductCategory,
  deleteProductCategory,
} from "@/features/products"
import { formatDate, queryClientParams } from "@/lib/server"
import { useQuery } from "@tanstack/react-query"
import React, { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuFolderTree as FolderTree,
  LuPencilLine as PencilLine,
  LuRotateCcw as RotateCcw,
  LuTrash2 as Trash2,
  LuCirclePlus as CirclePlus,
} from "react-icons/lu"
import ProductCategoryModalForm from "./components/ProductCategoryModalForm"
import ProductCategoryFormModal from "./components/ProductCategoryFormModal"

export default function ProductCategoriesPage() {
  const { setHeaderSectionPage } = useManagementLayoutState()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [selected, setSelected] = useState<ProductCategory | undefined>(undefined)

  // Search filters
  const [searchQuery, setSearchQuery] = useState<string>("")

  // Pagination
  const [page, setPage] = useState(1)
  const limit = 20

  // Build query params
  const queryParams: GetAllProductCategoriesParams = useMemo(() => {
    const params: GetAllProductCategoriesParams = { page, limit }
    if (searchQuery) params.search = searchQuery
    return params
  }, [searchQuery, page, limit])

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["product-categories", queryParams],
    queryFn: () => getAllProductCategories(queryParams),
    ...queryClientParams,
  })

  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsFormModalOpen(true)
  }, [])

  const handleUpdate = useCallback((productCategory: ProductCategory) => {
    setSelected(productCategory)
    setIsFormModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (productCategory: ProductCategory) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa danh mục "${productCategory.name}"?`)) {
        return
      }

      try {
        await deleteProductCategory(productCategory.id)
        showToast({
          status: "success",
          title: "Xóa danh mục sản phẩm thành công",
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

  const handleFormClose = useCallback(() => {
    setIsFormModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleFormSuccess = useCallback(() => {
    refetch()
  }, [refetch])

  const handleChangePage = (newPage: number) => {
    setPage(newPage)
  }

  useEffect(() => {
    setHeaderSectionPage({
      title: "Quản lý danh mục sản phẩm",
      subTitle: "Quản lý danh mục sản phẩm",
      icon: <FolderTree className="text-primary" />,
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
          label: "Tạo danh mục",
          onClick: handleCreate,
          icon: <CirclePlus size={19} />,
        },
      ],
    })
  }, [setHeaderSectionPage, refetch, handleCreate])

  return (
    <section>
      <div className="p-content">
        {/* Bộ lọc nhanh */}
        <div className="mb-3 flex gap-3 items-center flex-wrap">
          <SearchInput
            className="w-[320px]"
            placeholder="Tìm kiếm danh mục sản phẩm…"
            onChange={(value) => setSearchQuery(value)}
            onSubmit={() => {
              setPage(1)
              refetch()
            }}
            debounceDelay={300}
          />
        </div>
        <ProductCategoryTable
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
        title={
          selected ? `Chi tiết danh mục sản phẩm: ${selected.name}` : "Chi tiết danh mục sản phẩm"
        }
      >
        <ProductCategoryModalForm
          productCategory={selected}
          onClose={() => setIsModalOpen(false)}
        />
      </Modal>

      <Modal
        isOpen={isFormModalOpen}
        onClose={handleFormClose}
        title={selected ? `Chỉnh sửa danh mục: ${selected.name}` : "Tạo danh mục mới"}
      >
        <ProductCategoryFormModal
          productCategory={selected}
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      </Modal>
    </section>
  )
}

interface ProductCategoryTableProps {
  loading: boolean
  columnsData: ProductCategory[]
  total?: number
  page?: number
  limit?: number
  onUpdate: (productCategory: ProductCategory) => void
  onDelete: (productCategory: ProductCategory) => void
  onChangePage: (page: number) => void
}

const ProductCategoryTable = React.memo(function ProductCategoryTable({
  columnsData,
  total = 0,
  page = 1,
  limit = 10,
  loading,
  onUpdate,
  onDelete,
  onChangePage,
}: ProductCategoryTableProps) {
  const columns: DataColumn<ProductCategory>[] = useMemo(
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
        label: "Tên danh mục",
        className: "w-[250px] min-w-[250px] max-w-[250px] truncate",
      },
      {
        key: "description",
        label: "Mô tả",
        className: "w-[300px] min-w-[300px] max-w-[300px] truncate",
        render: (_: any, row: ProductCategory) => <div>{row.description || "-"}</div>,
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        render: (_: any, row: ProductCategory) => (
          <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>
        ),
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        render: (_: any, row: ProductCategory) => (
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
