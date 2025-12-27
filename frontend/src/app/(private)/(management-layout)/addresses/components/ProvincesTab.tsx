"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { deleteProvince, getProvinces } from "@/features/address"
import type { AddressMapping, Province } from "@/features/address"
import { formatDate, queryClientParams } from "@/lib/server"
import { getProviderName } from "@/lib/shared/enums/integration.enums"
import { useQuery } from "@tanstack/react-query"
import { ADDRESSES_PROVINCES_PAGINATED_KEY } from "@/lib/constants/query-key"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuChevronRight as ChevronRight,
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import AddressFormModal from "./AddressFormModal"
import AddressMappingModal from "./AddressMappingModal"

interface ProvincesTabProps {
  page: number
  search: string
  onPageChange: (page: number) => void
  onSearchChange: (search: string) => void
  onNavigateToDistricts: (provinceId: string, provinceName: string) => void
  createTrigger?: number
}

export default function ProvincesTab({
  page,
  search,
  onPageChange,
  onSearchChange,
  onNavigateToDistricts,
  createTrigger,
}: ProvincesTabProps) {
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)
  const [selected, setSelected] = useState<Province | undefined>(undefined)

  const {
    data: provincesPaginated,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [ADDRESSES_PROVINCES_PAGINATED_KEY, page, search],
    queryFn: () =>
      getProvinces({ page, limit: 20, search: search || undefined, includeMappings: true }),
    ...queryClientParams,
  })

  const provincesList = useMemo(() => provincesPaginated?.data || [], [provincesPaginated])

  const handleCreate = useCallback(() => {
    setSelected(undefined)
    setIsFormModalOpen(true)
  }, [])

  // Trigger create when createTrigger changes
  useEffect(() => {
    if (createTrigger && createTrigger > 0) {
      handleCreate()
    }
  }, [createTrigger, handleCreate])

  const handleUpdate = useCallback((item: Province) => {
    setSelected(item)
    setIsFormModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (item: Province) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa "${item.name}"?`)) {
        return
      }

      try {
        await deleteProvince(item.id)
        refetch()
        showToast({
          status: "success",
          title: "Xóa thành công",
        })
      } catch (e: any) {
        showToast({
          status: "failed",
          title: e?.message || "Xóa thất bại",
        })
      }
    },
    [refetch],
  )

  const handleFormClose = useCallback(() => {
    setIsFormModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleFormSuccess = useCallback(() => {
    refetch()
  }, [refetch])

  const handleMappingClose = useCallback(() => {
    setIsMappingModalOpen(false)
    setSelected(undefined)
  }, [])

  const handleMappingSuccess = useCallback(() => {
    refetch()
  }, [refetch])

  const handleMappingClick = useCallback((item: Province) => {
    setSelected(item)
    setIsMappingModalOpen(true)
  }, [])

  const columns: DataColumn<Province>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onNavigateToDistricts(row.id, row.name)}
              title="Xem quận/huyện"
              variant="primary"
              icon={<ChevronRight size={16} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => handleUpdate(row)}
              title="Chỉnh sửa"
              variant="primary"
              icon={<PencilLine size={16} />}
            />
            <SingleIconButton
              tabIndex={-1}
              onClick={() => handleDelete(row)}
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
        label: "Tên",
        className: "w-[300px] min-w-[300px] max-w-[300px] truncate",
      },
      {
        key: "code",
        field: "code",
        label: "Mã",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row) => <div>{row.code || "-"}</div>,
      },
      {
        key: "mappings",
        label: "Mappings",
        className: "w-[400px] min-w-[400px] max-w-[400px]",
        render: (_: any, row: Province) => {
          const mappings = (row as any).mappings || []
          if (mappings.length === 0) {
            return (
              <div className="flex items-center gap-2">
                <span className="text-slate-400 text-sm">Chưa có mapping</span>
                <SingleIconButton
                  tabIndex={-1}
                  onClick={() => handleMappingClick(row)}
                  title="Thêm mapping"
                  variant="primary"
                  icon={<CirclePlus size={14} />}
                />
              </div>
            )
          }
          return (
            <div className="flex flex-wrap gap-1.5">
              {mappings.map((mapping: AddressMapping) => (
                <button
                  key={mapping.id}
                  onClick={() => handleMappingClick(row)}
                  className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs hover:bg-blue-100 transition-colors flex items-center gap-1"
                  title={`${getProviderName(mapping.provider)}: ${mapping.providerAddressName || mapping.providerAddressId}`}
                >
                  <span className="font-medium">{getProviderName(mapping.provider)}</span>
                  {mapping.providerAddressName && (
                    <span className="text-blue-600">({mapping.providerAddressName})</span>
                  )}
                </button>
              ))}
              <SingleIconButton
                tabIndex={-1}
                onClick={() => handleMappingClick(row)}
                title="Thêm mapping"
                variant="primary"
                icon={<CirclePlus size={14} />}
              />
            </div>
          )
        },
      },
      {
        key: "createdAt",
        label: "Ngày tạo",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row) => <div>{formatDate(row.createdAt, "HH:mm dd/MM/yyyy")}</div>,
      },
      {
        key: "updatedAt",
        label: "Cập nhật lần cuối",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row) => <div>{formatDate(row.updatedAt, "HH:mm dd/MM/yyyy")}</div>,
      },
    ],
    [handleUpdate, handleDelete, handleMappingClick, onNavigateToDistricts],
  )

  return (
    <>
      <div className="mb-3 flex gap-3 items-center flex-wrap">
        <SearchInput
          className="w-[320px]"
          placeholder="Tìm kiếm tỉnh/thành..."
          defaultValue={search}
          onChange={onSearchChange}
          debounceDelay={300}
        />
      </div>

      <DataTable
        data={provincesList}
        columns={columns}
        loading={isLoading}
        page={page}
        limit={provincesPaginated?.limit || 20}
        totalItems={provincesPaginated?.total || 0}
        onPageChange={onPageChange}
      />

      <Modal
        isOpen={isFormModalOpen}
        onClose={handleFormClose}
        title={selected ? `Chỉnh sửa tỉnh/thành: ${selected.name}` : "Tạo tỉnh/thành mới"}
      >
        <AddressFormModal
          item={selected}
          type="provinces"
          onClose={handleFormClose}
          onSuccess={handleFormSuccess}
        />
      </Modal>

      <Modal
        isOpen={isMappingModalOpen}
        onClose={handleMappingClose}
        title={`Quản lý mapping địa chỉ: ${selected?.name || ""}`}
      >
        <AddressMappingModal
          item={selected}
          onClose={handleMappingClose}
          onSuccess={handleMappingSuccess}
        />
      </Modal>
    </>
  )
}
