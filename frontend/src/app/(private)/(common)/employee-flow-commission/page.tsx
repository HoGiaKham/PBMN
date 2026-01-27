"use client"

import Badge from "@/components/common/Badge"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import type { DataColumn } from "@/components/common/data-table/DataTable"
import DataTable from "@/components/common/data-table/DataTable"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import {
  useEmployeeFlowCommissionsQuery,
  useCreateEmployeeFlowCommissionMutation,
  useUpdateEmployeeFlowCommissionMutation,
  useDeleteEmployeeFlowCommissionMutation,
  type EmployeeFlowCommission,
  type GetEmployeeFlowCommissionDto,
} from "@/features/telesales"
import { useEmployeesQuery } from "@/features/employee"
import { useTelesalesFlowAssignmentsQuery } from "@/features/telesales/queries/useTelesalesFlowAssignmentQuery"
import { FILTER_STORAGE_KEYS, useFilterStorage } from "@/hooks/useFilterStorage"
import { formatDate } from "@/lib/server"
import { useCallback, useMemo, useState } from "react"
import { LuCirclePlus, LuPencilLine, LuRefreshCw, LuTrash2 } from "react-icons/lu"
import EmployeeFlowCommissionFormModal from "./components/EmployeeFlowCommissionFormModal"
import { CommissionType } from "@/features/telesales/types/employee-flow-commission.type"

export default function EmployeeFlowCommissionPage() {
  // Filter state
  const {
    filters,
    updateFilters,
  } = useFilterStorage<GetEmployeeFlowCommissionDto>({
    storageKey: FILTER_STORAGE_KEYS.EMPLOYEE_FLOW_COMMISSION,
    defaultFilters: {
      page: 1,
      limit: 20,
      employeeId: undefined,
      flowId: undefined,
      isActive: undefined,
    },
    overrideFilters: {
      page: 1,
      limit: 20,
    },
  })

  // Query data
  const { data, isLoading, refetch, isRefetching } = useEmployeeFlowCommissionsQuery(filters)

  // Mutations
  const createMutation = useCreateEmployeeFlowCommissionMutation()
  const updateMutation = useUpdateEmployeeFlowCommissionMutation()
  const deleteMutation = useDeleteEmployeeFlowCommissionMutation()

  // Modal state
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [editingCommission, setEditingCommission] = useState<EmployeeFlowCommission | null>(null)

  // Convert boolean filter to UI format
  const activeFilter: "all" | "active" | "inactive" =
    filters.isActive === undefined ? "all" : filters.isActive ? "active" : "inactive"

  // Handlers
  const handleCreate = useCallback(() => {
    setEditingCommission(null)
    setIsFormModalOpen(true)
  }, [])

  const handleEdit = useCallback((commission: EmployeeFlowCommission) => {
    setEditingCommission(commission)
    setIsFormModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (commission: EmployeeFlowCommission) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa cấu hình hoa hồng này?`)) {
        return
      }
      deleteMutation.mutate(commission.id)
    },
    [deleteMutation],
  )

  const handleFormSubmit = useCallback(
    async (data: any) => {
      if (editingCommission) {
        updateMutation.mutate(
          { id: editingCommission.id, data },
          {
            onSuccess: () => {
              setIsFormModalOpen(false)
              setEditingCommission(null)
            },
          },
        )
      } else {
        createMutation.mutate(data, {
          onSuccess: () => {
            setIsFormModalOpen(false)
            setEditingCommission(null)
          },
        })
      }
    },
    [editingCommission, createMutation, updateMutation],
  )

  const handleCloseModal = useCallback(() => {
    setIsFormModalOpen(false)
    setEditingCommission(null)
  }, [])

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
  const columns: DataColumn<EmployeeFlowCommission>[] = useMemo(
    () => [
      {
        key: "employee",
        label: "Nhân viên",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: EmployeeFlowCommission) => (
          <div className="text-[0.72rem]">
            {row.employee?.fullName || row.employeeId}
          </div>
        ),
      },
      {
        key: "flow",
        label: "Flow",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row: EmployeeFlowCommission) => (
          <div className="text-[0.72rem]">
            {row.flow?.name || row.flowId}
          </div>
        ),
      },
      {
        key: "commissionType",
        label: "Loại hoa hồng",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: EmployeeFlowCommission) => (
          <Badge
            colorClasses={
              row.commissionType === CommissionType.PERCENTAGE
                ? "bg-blue-50 text-blue-700 ring-1 ring-blue-200"
                : "bg-purple-50 text-purple-700 ring-1 ring-purple-200"
            }
          >
            {row.commissionType === CommissionType.PERCENTAGE ? "Phần trăm" : "Tổng đơn"}
          </Badge>
        ),
      },
      {
        key: "commissionValue",
        label: "Giá trị hoa hồng",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row: EmployeeFlowCommission) => (
          <div className="text-[0.72rem] font-semibold">
            {row.commissionType === CommissionType.PERCENTAGE
              ? `${row.commissionValue}%`
              : `${row.commissionValue.toLocaleString("vi-VN")} đ`}
          </div>
        ),
      },
      {
        key: "isActive",
        label: "Trạng thái",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row: EmployeeFlowCommission) => (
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
        render: (_: any, row: EmployeeFlowCommission) => (
          <div className="text-[0.72rem]">
            {formatDate(row.createdAt, "dd/MM/yyyy HH:mm")}
          </div>
        ),
      },
      {
        key: "actions",
        label: "Hành động",
        className: "w-[120px] min-w-[120px] max-w-[120px] text-center",
        render: (_: any, row: EmployeeFlowCommission) => (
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
      <div className="bg-white">
        <div className="px-content pt-content pb-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Cấu hình hoa hồng & KPI</h1>
              <p className="text-sm text-gray-600">Quản lý cấu hình hoa hồng và KPI cho nhân viên trong flow</p>
            </div>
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
                <span>Tạo cấu hình</span>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex gap-3 items-center">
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
      </div>

      {/* Table */}
      <div className="p-content">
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
      <EmployeeFlowCommissionFormModal
        open={isFormModalOpen}
        commission={editingCommission}
        onClose={handleCloseModal}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />
    </section>
  )
}
