"use client"

import { useEffect, useState, useMemo } from "react"
import { createAddressMapping, AddressType } from "@/features/address"
import type {
  Province,
  District,
  Ward,
  AddressMapping,
  CreateAddressMappingDto,
} from "@/features/address"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import SingleIconButton from "@/components/common/button/SingleIconButton"
import {
  LuTrash2 as Trash2,
  LuCirclePlus as CirclePlus,
  LuCheck as Check,
  LuX as X,
  LuPencilLine as PencilLine,
} from "react-icons/lu"

type AddressMappingModalProps = {
  item?: Province | District | Ward
  onClose: () => void
  onSuccess: () => void
}

type EditableMappingRow = {
  id: string // "new-{index}" for new rows, or existing mapping id
  provider: IntegrationProvider | null
  providerAddressId: string
  providerAddressName: string
  isNew: boolean
  isEditing: boolean
  originalMapping?: AddressMapping // For existing mappings
}

export default function AddressMappingModal({
  item,
  onClose: _onClose,
  onSuccess,
}: AddressMappingModalProps) {
  void _onClose // Suppress unused parameter warning
  const [loading, setLoading] = useState(false)
  const [rows, setRows] = useState<EditableMappingRow[]>([])

  const addressType = useMemo<AddressType | null>(() => {
    if (!item) return null
    if ("provinceId" in item === false) return AddressType.PROVINCE
    if ("districtId" in item === false) return AddressType.DISTRICT
    return AddressType.WARD
  }, [item])

  const internalId = useMemo(() => {
    return item?.id || ""
  }, [item])

  // Initialize rows from item.mappings
  useEffect(() => {
    if (!item) {
      setRows([])
      return
    }

    const mappings = (item as any).mappings || []
    const initialRows: EditableMappingRow[] = mappings.map((mapping: AddressMapping) => ({
      id: mapping.id,
      provider: mapping.provider,
      providerAddressId: mapping.providerAddressId,
      providerAddressName: mapping.providerAddressName || "",
      isNew: false,
      isEditing: false,
      originalMapping: mapping,
    }))

    setRows(initialRows)
  }, [item])

  const providers = useMemo(() => {
    return Object.values(IntegrationProvider).map((p) => ({
      label: p.toUpperCase(),
      value: p,
    }))
  }, [])

  const handleAddNewRow = () => {
    const newRow: EditableMappingRow = {
      id: `new-${Date.now()}`,
      provider: null,
      providerAddressId: "",
      providerAddressName: "",
      isNew: true,
      isEditing: true,
    }
    setRows([...rows, newRow])
  }

  const handleDeleteRow = (id: string) => {
    setRows(rows.filter((row) => row.id !== id))
  }

  const handleStartEdit = (id: string) => {
    setRows(
      rows.map((row) =>
        row.id === id
          ? {
              ...row,
              isEditing: true,
            }
          : row,
      ),
    )
  }

  const handleCancelEdit = (id: string) => {
    const row = rows.find((r) => r.id === id)
    if (!row) return

    if (row.isNew) {
      // Remove new row if canceling
      setRows(rows.filter((r) => r.id !== id))
    } else {
      // Restore original values
      setRows(
        rows.map((r) =>
          r.id === id
            ? {
                ...r,
                isEditing: false,
                provider: r.originalMapping?.provider || null,
                providerAddressId: r.originalMapping?.providerAddressId || "",
                providerAddressName: r.originalMapping?.providerAddressName || "",
              }
            : r,
        ),
      )
    }
  }

  const handleUpdateRow = (id: string, field: keyof EditableMappingRow, value: any) => {
    setRows(
      rows.map((row) =>
        row.id === id
          ? {
              ...row,
              [field]: value,
            }
          : row,
      ),
    )
  }

  const handleSaveRow = async (row: EditableMappingRow) => {
    if (!row.provider || !row.providerAddressId) {
      showToast({
        status: "failed",
        title: "Vui lòng điền đầy đủ Provider và Provider Address ID",
      })
      return
    }

    setLoading(true)
    try {
      const dto: CreateAddressMappingDto = {
        addressType: addressType!,
        internalId,
        provider: row.provider,
        providerAddressId: row.providerAddressId,
        ...(row.providerAddressName && { providerAddressName: row.providerAddressName }),
      }

      const savedMapping = await createAddressMapping(dto)
      showToast({
        status: "success",
        title: row.isNew ? "Tạo mapping thành công" : "Cập nhật mapping thành công",
      })

      // Trigger onSuccess callback to refresh parent
      onSuccess()

      // Update row state with saved mapping data
      setRows(
        rows.map((r) =>
          r.id === row.id
            ? {
                ...r,
                id: savedMapping.id, // Update with real ID from server
                isNew: false,
                isEditing: false,
                originalMapping: savedMapping,
              }
            : r,
        ),
      )
    } catch (error: any) {
      showToast({
        status: "failed",
        title: error?.message || "Thao tác thất bại",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!item) {
    return <div className="p-4">Không có dữ liệu</div>
  }

  return (
    <div className="min-w-[900px] bg-white rounded-md w-full max-h-[80vh] overflow-y-auto">
      <div className="p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold mb-2">Thông tin địa chỉ</h3>
          <div className="text-sm text-slate-600 space-y-1">
            <div>
              <span className="font-medium">Tỉnh/Thành:</span> {(item as Province).name || "-"}
            </div>
            {addressType !== AddressType.PROVINCE && (
              <div>
                <span className="font-medium">Quận/Huyện:</span> {(item as District).name || "-"}
              </div>
            )}
            {addressType === AddressType.WARD && (
              <div>
                <span className="font-medium">Phường/Xã:</span> {(item as Ward).name || "-"}
              </div>
            )}
          </div>
        </div>

        <div className="mb-4 flex justify-between items-center">
          <h3 className="text-lg font-semibold">Mappings theo Provider</h3>
          <Button onClick={handleAddNewRow} disabled={loading}>
            <CirclePlus size={16} className="mr-2 inline" />
            Thêm mapping
          </Button>
        </div>

        {rows.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            Chưa có mapping nào. Nhấn &quot;Thêm mapping&quot; để tạo mới.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border border-line rounded-lg overflow-hidden">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold w-[100px]">Hành động</th>
                  <th className="px-4 py-3 text-left font-semibold w-[150px]">Provider</th>
                  <th className="px-4 py-3 text-left font-semibold w-[200px]">
                    Provider Address ID
                  </th>
                  <th className="px-4 py-3 text-left font-semibold w-[250px]">
                    Provider Address Name
                  </th>
                  <th className="px-4 py-3 text-left font-semibold w-[100px]">Xóa</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-line even:bg-slate-50/40">
                    <td className="px-4 py-3">
                      {row.isEditing ? (
                        <div className="flex items-center gap-2">
                          <SingleIconButton
                            tabIndex={-1}
                            onClick={() => handleSaveRow(row)}
                            title="Lưu"
                            variant="primary"
                            icon={<Check size={16} />}
                            disabled={loading || !row.provider || !row.providerAddressId}
                          />
                          <button
                            type="button"
                            onClick={() => handleCancelEdit(row.id)}
                            title="Hủy"
                            disabled={loading}
                            className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <SingleIconButton
                          tabIndex={-1}
                          onClick={() => handleStartEdit(row.id)}
                          title="Chỉnh sửa"
                          variant="primary"
                          icon={<PencilLine size={16} />}
                          disabled={loading}
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.isEditing ? (
                        <DefaultSelectDropdown
                          options={providers}
                          value={row.provider || null}
                          onChange={(option) =>
                            handleUpdateRow(row.id, "provider", option ? option.value : null)
                          }
                          getLabel={(option) => option.label}
                          getValue={(option) => option.value}
                          placeholder="Chọn provider..."
                          buttonClassName="!py-2 !text-sm"
                          disabled={!row.isNew} // Can't change provider for existing mappings
                        />
                      ) : (
                        <div className="font-medium">{row.provider?.toUpperCase() || "-"}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.isEditing ? (
                        <BaseTextInput
                          value={row.providerAddressId}
                          onChange={(v) => handleUpdateRow(row.id, "providerAddressId", v)}
                          placeholder="Nhập ID địa chỉ của provider"
                          className="!py-2 !text-sm"
                        />
                      ) : (
                        <div>{row.providerAddressId || "-"}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.isEditing ? (
                        <BaseTextInput
                          value={row.providerAddressName}
                          onChange={(v) => handleUpdateRow(row.id, "providerAddressName", v)}
                          placeholder="Tên địa chỉ (tùy chọn)"
                          className="!py-2 !text-sm"
                        />
                      ) : (
                        <div>{row.providerAddressName || "-"}</div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <SingleIconButton
                        tabIndex={-1}
                        onClick={() => handleDeleteRow(row.id)}
                        title="Xóa"
                        variant="danger"
                        icon={<Trash2 size={16} />}
                        disabled={loading}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
