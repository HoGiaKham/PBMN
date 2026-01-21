"use client"

import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { showToast } from "@/components/common/ToastMessage"
import type { Product, ProductAttribute } from "@/features/products"
import {
  deleteProductAttribute,
  getProductAttributes,
  upsertSingleAttribute,
} from "@/features/products/services/product-attribute-service"
import { PRODUCT_ATTRIBUTES_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { slugify } from "@/lib/shared/utils/slugify"
import { useQuery } from "@tanstack/react-query"
import { memo, useCallback, useEffect, useState } from "react"
import { LuPlus, LuSave, LuTrash2, LuX } from "react-icons/lu"

interface ProductAttributeFormProps {
  product: Product
  attributes: ProductAttribute[]
  onSubmit?: (attributes: ProductAttributeDto[]) => void
}

interface ProductAttributeDto {
  id?: string
  code: string
  name: string
  sortOrder?: number
  values: ProductAttributeValueDto[]
}

interface ProductAttributeValueDto {
  id?: string
  value: string
  sortOrder?: number
  isPendingDelete?: boolean
}

interface AttributeRowState {
  id?: string
  code: string
  name: string
  sortOrder: number
  values: ProductAttributeValueDto[]
  newValueInput: string
  isSaving: boolean
  isDeleting: boolean
}

const ProductAttributeForm = memo(function ProductAttributeForm({
  product,
}: ProductAttributeFormProps) {
  const [rows, setRows] = useState<AttributeRowState[]>([])
  const [manuallyEditedCodes, setManuallyEditedCodes] = useState<Set<number>>(new Set())

  // Fetch attributes
  const { data: attributes = [], refetch: refetchAttributes } = useQuery({
    queryKey: [PRODUCT_ATTRIBUTES_KEY, product.id],
    queryFn: () => getProductAttributes(product.id),
    ...queryClientParams,
    enabled: !!product.id,
  })

  // Load attributes into rows
  useEffect(() => {
    if (attributes.length > 0) {
      const loadedRows: AttributeRowState[] = attributes.map((attr, index) => ({
        id: attr.id,
        code: attr.code,
        name: attr.name,
        sortOrder: attr.sortOrder ?? index,
        values: (attr.values || []).map((val) => ({
          id: val.id,
          value: val.value,
          sortOrder: val.sortOrder,
          isPendingDelete: false,
        })),
        newValueInput: "",
        isSaving: false,
        isDeleting: false,
      }))
      setRows(loadedRows)
      setManuallyEditedCodes(new Set())
    } else {
      setRows([])
      setManuallyEditedCodes(new Set())
    }
  }, [attributes])

  const handleAddRow = useCallback(() => {
    setRows((prev) => [
      ...prev,
      {
        code: "",
        name: "",
        sortOrder: prev.length,
        values: [],
        newValueInput: "",
        isSaving: false,
        isDeleting: false,
      },
    ])
  }, [])

  const handleRemoveRow = useCallback((index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index))
    setManuallyEditedCodes((prev) => {
      const newSet = new Set<number>()
      prev.forEach((oldIndex) => {
        if (oldIndex < index) {
          newSet.add(oldIndex)
        } else if (oldIndex > index) {
          newSet.add(oldIndex - 1)
        }
      })
      return newSet
    })
  }, [])

  const handleNameChange = useCallback(
    (index: number, name: string) => {
      setRows((prev) => {
        const next = [...prev]
        next[index] = { ...next[index], name }

        // Auto-generate code
        if (!manuallyEditedCodes.has(index)) {
          const slugifiedCode = slugify(name)
          if (slugifiedCode) {
            next[index].code = slugifiedCode
          }
        }

        return next
      })
    },
    [manuallyEditedCodes],
  )

  const handleCodeChange = useCallback((index: number, code: string) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], code }
      return next
    })
    setManuallyEditedCodes((prev) => new Set(prev).add(index))
  }, [])

  const handleValueChange = useCallback((rowIndex: number, valueIndex: number, value: string) => {
    setRows((prev) => {
      const next = [...prev]
      next[rowIndex].values[valueIndex].value = value
      return next
    })
  }, [])

  const handleDeleteValue = useCallback((rowIndex: number, valueIndex: number) => {
    setRows((prev) => {
      const next = [...prev]
      const value = next[rowIndex].values[valueIndex]
      // If has id, mark as pending delete, otherwise remove from array
      if (value.id) {
        value.isPendingDelete = true
      } else {
        next[rowIndex].values = next[rowIndex].values.filter((_, i) => i !== valueIndex)
      }
      return next
    })
  }, [])

  const handleAddNewValue = useCallback((rowIndex: number) => {
    setRows((prev) => {
      const next = [...prev]
      const newValue = next[rowIndex].newValueInput.trim()
      if (newValue) {
        // Check if value already exists
        const exists = next[rowIndex].values.some(
          (v) => !v.isPendingDelete && v.value.trim().toLowerCase() === newValue.toLowerCase(),
        )
        if (!exists) {
          next[rowIndex].values.push({
            value: newValue,
            sortOrder: next[rowIndex].values.length,
            isPendingDelete: false,
          })
          next[rowIndex].newValueInput = ""
        }
      }
      return next
    })
  }, [])

  const handleNewValueInputChange = useCallback((rowIndex: number, value: string) => {
    setRows((prev) => {
      const next = [...prev]
      next[rowIndex].newValueInput = value
      return next
    })
  }, [])

  const handleSaveRow = useCallback(
    async (index: number) => {
      const row = rows[index]
      console.log(row)
      if (!row.name || !row.name.trim()) {
        showToast({
          status: "failed",
          title: "Tên thuộc tính không được để trống",
        })
        return
      }

      const validValues = row.values.filter((v) => !v.isPendingDelete && v.value && v.value.trim())
      if (validValues.length === 0) {
        showToast({
          status: "failed",
          title: "Cần ít nhất một giá trị",
        })
        return
      }

      setRows((prev) => {
        const next = [...prev]
        next[index].isSaving = true
        return next
      })

      try {
        console.log(validValues)
        const result = await upsertSingleAttribute(product.id, row.id, {
          code: row.code || slugify(row.name),
          name: row.name,
          sortOrder: row.sortOrder,
          values: validValues.map((v, i) => {
            const valueDto: { id?: string; value: string; sortOrder?: number } = {
              value: v.value.trim(),
              sortOrder: v.sortOrder ?? i,
            }
            // Only include id if it exists (for existing values)
            if (v.id) {
              valueDto.id = v.id
            }
            return valueDto
          }),
        })

        if (result.success && result.data) {
          showToast({
            status: "success",
            title: row.id ? "Cập nhật thành công" : "Tạo mới thành công",
          })
          await refetchAttributes()
        } else {
          throw new Error(result.message || "Lỗi không xác định")
        }
      } catch (error: any) {
        showToast({
          status: "failed",
          title: "Lưu thất bại",
          content: error?.message || "Vui lòng thử lại",
        })
      } finally {
        setRows((prev) => {
          const next = [...prev]
          next[index].isSaving = false
          return next
        })
      }
    },
    [rows, product.id, refetchAttributes],
  )

  const handleDeleteRow = useCallback(
    async (index: number) => {
      const row = rows[index]
      if (!row.id) {
        // New row, just remove from state
        handleRemoveRow(index)
        return
      }

      if (!confirm(`Bạn có chắc chắn muốn xóa thuộc tính "${row.name}"?`)) {
        return
      }

      setRows((prev) => {
        const next = [...prev]
        next[index].isDeleting = true
        return next
      })

      try {
        await deleteProductAttribute(product.id, row.id)
        showToast({
          status: "success",
          title: "Xóa thành công",
        })
        await refetchAttributes()
      } catch (error: any) {
        showToast({
          status: "failed",
          title: "Xóa thất bại",
          content: error?.message || "Vui lòng thử lại",
        })
        setRows((prev) => {
          const next = [...prev]
          next[index].isDeleting = false
          return next
        })
      }
    },
    [rows, product.id, refetchAttributes, handleRemoveRow],
  )

  const hasPendingDeletes = (row: AttributeRowState) => {
    return row.values.some((v) => v.isPendingDelete)
  }

  return (
    <div className="bg-white rounded-df border border-line p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h6 className="text-sm font-semibold text-slate-700">Thuộc tính sản phẩm</h6>
        <Button onClick={handleAddRow} size="sm" variant="primary">
          <LuPlus size={14} />
          Thêm thuộc tính
        </Button>
      </div>
      {/* Table */}
      <div className="overflow-x-auto">
        <div className="border border-line rounded-df">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-line">
                <th className="px-3 py-2 text-center text-xs font-semibold text-slate-700 border-r border-line w-28">
                  Thao tác
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line w-12">
                  STT
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line">
                  Tên thuộc tính
                </th>
                <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700 border-r border-line">
                  Giá trị
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-center text-xs text-slate-500">
                    Chưa có thuộc tính nào. Hãy thêm thuộc tính mới.
                  </td>
                </tr>
              ) : (
                rows.map((row, index) => (
                  <tr
                    key={row.id || `new-${index}`}
                    className="border-b border-line hover:bg-slate-50 transition-colors last:border-b-0"
                  >
                    {/* Actions column */}
                    <td className="px-3 py-2 border-r border-line">
                      <div className="flex items-center justify-center gap-1.5">
                        {hasPendingDeletes(row) && (
                          <span className="text-[10px] text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                            Đã xóa, đang đợi lưu
                          </span>
                        )}

                        <button
                          onClick={() => handleSaveRow(index)}
                          disabled={row.isSaving || row.isDeleting}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          type="button"
                          title="Lưu thuộc tính"
                        >
                          <LuSave size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteRow(index)}
                          disabled={row.isSaving || row.isDeleting}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                          type="button"
                          title="Xóa thuộc tính"
                        >
                          <LuTrash2 size={14} />
                        </button>
                      </div>
                    </td>

                    {/* Index column */}
                    <td className="px-3 py-2 border-r border-line text-center text-xs text-slate-600">
                      {index + 1}
                    </td>

                    {/* Name column */}
                    <td className="px-3 py-2 border-r border-line min-w-[300px] max-w-[300px]">
                      <BaseTextInput
                        value={row.name}
                        onChange={(v: string) => handleNameChange(index, v)}
                        placeholder="vd: Màu sắc"
                        className="w-full text-sm"
                      />
                    </td>

                    {/* Values column */}
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {/* Existing values as inputs */}
                        {row.values.map((val, valIndex) => (
                          <div key={valIndex} className="relative inline-block">
                            <BaseTextInput
                              value={val.value}
                              onChange={(v: string) => handleValueChange(index, valIndex, v)}
                              placeholder="Giá trị..."
                              className={`pr-7 text-sm ${val.isPendingDelete ? "bg-red-50 border-red-300 text-red-600" : ""}`}
                              disabled={val.isPendingDelete}
                            />
                            <button
                              onClick={() => handleDeleteValue(index, valIndex)}
                              className={`absolute right-0.5 top-1/2 -translate-y-1/2 p-1 rounded transition-colors ${
                                val.isPendingDelete
                                  ? "text-red-400 cursor-not-allowed"
                                  : "text-red-600 hover:bg-red-50"
                              }`}
                              type="button"
                              disabled={val.isPendingDelete}
                              title={val.isPendingDelete ? "Đã xóa, đang đợi lưu" : "Xóa giá trị"}
                            >
                              <LuX size={14} />
                            </button>
                          </div>
                        ))}

                        {/* Input to add new value */}
                        <div className="flex items-center gap-1.5">
                          <BaseTextInput
                            value={row.newValueInput}
                            onChange={(v: string) => handleNewValueInputChange(index, v)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault()
                                handleAddNewValue(index)
                              }
                            }}
                            placeholder="Nhập giá trị mới..."
                            className="flex-1 text-sm"
                          />
                          <button
                            onClick={() => handleAddNewValue(index)}
                            disabled={!row.newValueInput.trim()}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                            type="button"
                            title="Thêm giá trị"
                          >
                            <LuPlus size={14} />
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
})

export default ProductAttributeForm
