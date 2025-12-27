"use client"

import SingleIconButton from "@/components/common/button/SingleIconButton"
import DataTable, { type DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import Modal from "@/components/common/modal/Modal"
import { showToast } from "@/components/common/ToastMessage"
import { deleteDistrict, getDistricts } from "@/features/address"
import type { AddressMapping, District } from "@/features/address"
import { formatDate, queryClientParams } from "@/lib/server"
import { getProviderName } from "@/lib/shared/enums/integration.enums"
import { useQuery } from "@tanstack/react-query"
import { ADDRESSES_DISTRICTS_PAGINATED_KEY } from "@/lib/constants/query-key"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuChevronRight as ChevronRight,
  LuCirclePlus as CirclePlus,
  LuPencilLine as PencilLine,
  LuTrash2 as Trash2,
} from "react-icons/lu"
import AddressFormModal from "./AddressFormModal"
import AddressMappingModal from "./AddressMappingModal"

interface DistrictsTabProps {
  page: number
  search: string
  provinceSearch: string
  onPageChange: (page: number) => void
  onSearchChange: (search: string) => void
  onProvinceSearchChange: (provinceSearch: string) => void
  onNavigateToWards: (districtId: string, districtName: string, provinceName?: string) => void
  createTrigger?: number
}

export default function DistrictsTab({
  page,
  search,
  provinceSearch,
  onPageChange,
  onSearchChange,
  onProvinceSearchChange,
  onNavigateToWards,
  createTrigger,
}: DistrictsTabProps) {
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [isMappingModalOpen, setIsMappingModalOpen] = useState(false)
  const [selected, setSelected] = useState<District | undefined>(undefined)

  // Combine search terms - backend will need to support provinceSearch separately
  // For now, we'll use search for district name and try to find province by name
  const {
    data: districtsPaginated,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [ADDRESSES_DISTRICTS_PAGINATED_KEY, page, search, provinceSearch],
    queryFn: () => {
      // TODO: Backend needs to support provinceSearch parameter
      // For now, we'll use search for district name only
      // If provinceSearch is provided, we might need to find province ID first
      return getDistricts({ page, limit: 20, search: search || undefined, includeMappings: true })
    },
    ...queryClientParams,
  })

  const districtsList = useMemo(() => districtsPaginated?.data || [], [districtsPaginated])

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

  const handleUpdate = useCallback((item: District) => {
    setSelected(item)
    setIsFormModalOpen(true)
  }, [])

  const handleDelete = useCallback(
    async (item: District) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa "${item.name}"?`)) {
        return
      }

      try {
        await deleteDistrict(item.id)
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

  const handleMappingClick = useCallback((item: District) => {
    setSelected(item)
    setIsMappingModalOpen(true)
  }, [])

  const columns: DataColumn<District>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[200px] min-w-[200px] max-w-[200px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            <SingleIconButton
              tabIndex={-1}
              onClick={() => onNavigateToWards(row.id, row.name, row.province?.name)}
              title="Xem phường/xã"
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
        key: "province",
        label: "Tỉnh/Thành",
        className: "w-[250px] min-w-[250px] max-w-[250px]",
        render: (_: any, row: District) => <div>{row.province?.name || "-"}</div>,
      },
      {
        key: "mappings",
        label: "Mappings",
        className: "w-[400px] min-w-[400px] max-w-[400px]",
        render: (_: any, row: District) => {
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
    [handleUpdate, handleDelete, handleMappingClick, onNavigateToWards],
  )

  return (
    <>
      <div className="mb-3 flex gap-3 items-center flex-wrap">
        <SearchInput
          className="w-[320px]"
          placeholder="Tìm kiếm tỉnh/thành..."
          defaultValue={provinceSearch}
          onChange={onProvinceSearchChange}
          debounceDelay={300}
        />
        <SearchInput
          className="w-[320px]"
          placeholder="Tìm kiếm quận/huyện..."
          defaultValue={search}
          onChange={onSearchChange}
          debounceDelay={300}
        />
      </div>

      <DataTable
        data={districtsList}
        columns={columns}
        loading={isLoading}
        page={page}
        limit={districtsPaginated?.limit || 20}
        totalItems={districtsPaginated?.total || 0}
        onPageChange={onPageChange}
      />

      <Modal
        isOpen={isFormModalOpen}
        onClose={handleFormClose}
        title={selected ? `Chỉnh sửa quận/huyện: ${selected.name}` : "Tạo quận/huyện mới"}
      >
        <AddressFormModal
          item={selected}
          type="districts"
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
