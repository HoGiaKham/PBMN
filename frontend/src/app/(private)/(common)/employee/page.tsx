"use client"

import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import {
  useCreateEmployeeMutation,
  useDeleteEmployeeMutation,
  useEmployeesQuery,
  useUpdateEmployeeMutation,
  type Employee,
  type GetEmployeeDto,
} from "@/features/employee"
import { FILTER_STORAGE_KEYS, useFilterStorage } from "@/hooks/useFilterStorage"
import { formatDate } from "@/lib/server"
import { useCallback, useMemo, useState } from "react"
import { LuChevronRight, LuCirclePlus, LuPencilLine, LuRefreshCw, LuTrash2 } from "react-icons/lu"
import EmployeeFormModal from "./components/EmployeeFormModal"

export default function EmployeePage() {
  // Filter state
  const {
    filters,
    updateFilters,
  } = useFilterStorage<GetEmployeeDto>({
    storageKey: FILTER_STORAGE_KEYS.EMPLOYEE,
    defaultFilters: {
      page: 1,
      limit: 20,
      search: "",
      isActive: undefined,
    },
    overrideFilters: {
      page: 1,
      limit: 20,
    },
  })

  // Query data
  const { data, isLoading, refetch, isRefetching } = useEmployeesQuery(filters)

  // Mutations
  const createMutation = useCreateEmployeeMutation()
  const updateMutation = useUpdateEmployeeMutation()
  const deleteMutation = useDeleteEmployeeMutation()

  // Modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)

  // Convert boolean filter to UI format
  const activeFilter: "all" | "active" | "inactive" =
    filters.isActive === undefined ? "all" : filters.isActive ? "active" : "inactive"

  // Handlers
  const handleCreate = useCallback(() => {
    setEditingEmployee(null)
    setIsFormModalOpen(true)
  }, [])

  const handleEdit = useCallback((employee: Employee) => {
    setEditingEmployee(employee)
    setIsFormModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (employee: Employee) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa nhân viên "${employee.fullName}"?`)) {
        return
      }
      deleteMutation.mutate(employee.id)
    },
    [deleteMutation],
  )

  const handleFormSubmit = useCallback(
    async (data: any) => {
      if (editingEmployee) {
        updateMutation.mutate(
          { id: editingEmployee.id, data },
          {
            onSuccess: () => {
              setIsFormModalOpen(false)
              setEditingEmployee(null)
            },
          },
        )
      } else {
        createMutation.mutate(data, {
          onSuccess: () => {
            setIsFormModalOpen(false)
            setEditingEmployee(null)
          },
        })
      }
    },
    [editingEmployee, createMutation, updateMutation],
  )

  const handleCloseModal = useCallback(() => {
    setIsFormModalOpen(false)
    setEditingEmployee(null)
  }, [])

  const handleSearchChange = useCallback(
    (value: string) => {
      updateFilters({ search: value || undefined, page: 1 })
    },
    [updateFilters],
  )

  const handleActiveFilterChange = useCallback(
    (filter: "all" | "active" | "inactive") => {
      const isActive = filter === "all" ? undefined : filter === "active"
      updateFilters({ isActive, page: 1 })
    },
    [updateFilters],
  )

  const handleChangePage = useCallback(
    (newPage: number) => {
      updateFilters({ page: newPage })
    },
    [updateFilters],
  )

  const handleRefresh = useCallback(() => {
    refetch()
  }, [refetch])

  // Table columns
  const columns: DataColumn<Employee>[] = useMemo(
    () => [
      {
        key: "code",
        label: "Mã nhân viên",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem] font-semibold">{row.code}</div>
        ),
      },
      {
        key: "fullName",
        label: "Họ và tên",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem]">{row.fullName}</div>
        ),
      },
      {
        key: "email",
        label: "Email",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem]">{row.email || "-"}</div>
        ),
      },
      {
        key: "phone",
        label: "Số điện thoại",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem]">{row.phone || "-"}</div>
        ),
      },
      {
        key: "address",
        label: "Địa chỉ",
        className: "w-[250px] min-w-[250px] max-w-[250px] truncate",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem]">{row.address || "-"}</div>
        ),
      },
      {
        key: "isActive",
        label: "Trạng thái",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: Employee) => (
          <Badge
            colorClasses={
              row.isActive
                ? "bg-green-50 text-green-700 ring-1 ring-green-200"
                : "bg-red-50 text-red-700 ring-1 ring-red-200"
            }
          >
            {row.isActive ? "Hoạt động" : "Không hoạt động"}
          </Badge>
        ),
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: Employee) => (
          <div className="text-[0.72rem]">
            {formatDate(row.createdAt, "dd/MM/yyyy HH:mm")}
          </div>
        ),
      },
      {
        key: "actions",
        label: "Hành động",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-center",
        render: (_: any, row: Employee) => (
          <div className="flex items-center justify-center gap-1">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => handleEdit(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<LuPencilLine size={16} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => handleDelete(row)}
              title="Xóa"
              variant="danger"
              icon={<LuTrash2 size={16} />}
            />
          </div>
        ),
      },
    ],
    [handleEdit, handleDelete],
  )

  return (
    <section className="pb-20">
      {/* Header với filter và button tạo mới */}
      <div className="bg-white p-content border-b border-line">
        <div className="flex items-center justify-between">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-2 text-sm text-gray-600">
              <li>
                <a
                  href="/"
                  className="hover:text-gray-900 transition-colors"
                >
                  Trang chủ
                </a>
              </li>

              <li className="flex items-center gap-2">
                <LuChevronRight size={14} className="text-gray-400" />
                <a
                  href="/employees"
                  className="hover:text-gray-900 transition-colors"
                >
                  Quản lý nhân viên
                </a>
              </li>

              <li className="flex items-center gap-2">
                <LuChevronRight size={14} className="text-gray-400" />
                <span className="font-medium text-gray-900">
                  Danh sách nhân viên
                </span>
              </li>
            </ol>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isLoading || isRefetching}
              className="btn-sm-default"
              title="Làm mới dữ liệu"
            >
              <LuRefreshCw size={14} className={isLoading || isRefetching ? "animate-spin" : ""} />
              <span>Làm mới</span>
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="btn-sm-primary"
            >
              <LuCirclePlus size={18} />
              <span>Tạo nhân viên</span>
            </button>
          </div>
        </div>
      </div>


      {/* Table */}
      <div className="p-content">
        <div className="mb-2">
          {/* Filters */}
          <div className="flex gap-3 items-center">
            <div className="w-[300px]">
              <SearchInput
                className="w-full"
                placeholder="Tìm kiếm theo mã, tên, email, số điện thoại"
                defaultValue={filters.search || ""}
                onChange={handleSearchChange}
                debounceDelay={300}
              />
            </div>
            <div className="w-[200px]">
              <DefaultSelectDropdown
                options={[
                  { value: "all", label: "Tất cả" },
                  { value: "active", label: "Hoạt động" },
                  { value: "inactive", label: "Không hoạt động" },
                ]}
                value={activeFilter}
                label="Trạng thái"
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(opt) =>
                  handleActiveFilterChange(opt?.value as "all" | "active" | "inactive")
                }
                buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
                labelTextClassName="!text-xs"
                dropdownClassName="!min-w-[150px]"
                optionTextClassName="!text-xs"
                labelClassName="!py-2 !px-3 !text-xs"
                usePortal={true}
              />
            </div>
          </div>
        </div>
        <DataTable
          data={data?.data || []}
          columns={columns}
          loading={isLoading || isRefetching}
          page={data?.page || 1}
          limit={data?.limit || 20}
          totalItems={data?.total || 0}
          onPageChange={handleChangePage}
          setLimit={(limit: number) => updateFilters({ limit })}
          size="compact"
        />
      </div>

      {/* Form Modal */}
      <EmployeeFormModal
        open={isFormModalOpen}
        employee={editingEmployee}
        onClose={handleCloseModal}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </section>
  )
}
