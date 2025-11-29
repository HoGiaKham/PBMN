"use client"

import { useMemo, useState, useCallback } from "react"
import DataTable, { DataColumn } from "@/components/common/data-table/DataTable"
import SearchInput from "@/components/common/form/SearchInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import { formatDate } from "@/lib/server"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { AddressType, AddressMapping } from "@/features/address"
import { LuPencilLine as PencilLine, LuTrash2 as Trash2 } from "react-icons/lu"

const getAddressTypeLabel = (type: AddressType): string => {
  const labels: Record<AddressType, string> = {
    [AddressType.PROVINCE]: "Tỉnh/Thành",
    [AddressType.DISTRICT]: "Quận/Huyện",
    [AddressType.WARD]: "Phường/Xã",
  }
  return labels[type] || type
}

type ProviderMappingsTabProps = {
  data: AddressMapping[]
  loading: boolean
  page: number
  limit: number
  totalItems: number
  onPageChange: (page: number) => void
  onEdit?: (mapping: AddressMapping) => void
  onDelete?: (mapping: AddressMapping) => void
}

export default function ProviderMappingsTab({
  data,
  loading,
  page,
  limit,
  totalItems,
  onPageChange,
  onEdit,
  onDelete,
}: ProviderMappingsTabProps) {
  const columns: DataColumn<AddressMapping>[] = useMemo(
    () => [
      {
        key: "action",
        label: "Hành động",
        className: "w-[120px] min-w-[120px] max-w-[120px] whitespace-nowrap text-center",
        render: (_: any, row) => (
          <div className="justify-center flex items-center gap-2">
            {onEdit && (
              <SingleIconButton
                tabIndex={-1}
                onClick={() => onEdit(row)}
                title="Chỉnh sửa"
                variant="primary"
                icon={<PencilLine size={16} />}
              />
            )}
            {onDelete && (
              <SingleIconButton
                tabIndex={-1}
                onClick={() => onDelete(row)}
                title="Xoá"
                variant="danger"
                icon={<Trash2 size={16} />}
              />
            )}
          </div>
        ),
      },
      {
        key: "provider",
        label: "Provider",
        className: "w-[180px] min-w-[180px] max-w-[180px]",
        render: (_: any, row) => <div className="font-medium">{getProviderName(row.provider)}</div>,
      },
      {
        key: "addressType",
        label: "Loại địa chỉ",
        className: "w-[150px] min-w-[150px] max-w-[150px]",
        render: (_: any, row) => <div>{getAddressTypeLabel(row.addressType)}</div>,
      },
      {
        key: "internalAddressName",
        label: "Tên địa chỉ",
        className: "w-[250px] min-w-[250px] max-w-[250px] truncate",
        render: (_: any, row) => <div className="font-medium">{row.internalAddressName || "-"}</div>,
      },
      {
        key: "internalAddressCode",
        label: "Mã địa chỉ",
        className: "w-[120px] min-w-[120px] max-w-[120px]",
        render: (_: any, row) => <div className="font-mono text-sm">{row.internalAddressCode || "-"}</div>,
      },
      {
        key: "providerAddressId",
        label: "Provider Address ID",
        className: "w-[200px] min-w-[200px] max-w-[200px] truncate",
        render: (_: any, row) => <div className="font-mono text-sm">{row.providerAddressId}</div>,
      },
      {
        key: "providerAddressName",
        label: "Provider Address Name",
        className: "w-[300px] min-w-[300px] max-w-[300px] truncate",
        render: (_: any, row) => <div>{row.providerAddressName || "-"}</div>,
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
    [onEdit, onDelete],
  )

  return (
    <DataTable
      data={data}
      columns={columns}
      loading={loading}
      size="compact"
      page={page}
      limit={limit}
      totalItems={totalItems}
      onPageChange={onPageChange}
    />
  )
}

