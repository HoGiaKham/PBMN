"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { LuRotateCcw } from "react-icons/lu"
import { Form } from "../../../../../components/core/form/Form"
import { FormInput } from "../../../../../components/core/form/FormInput"
import { FormSelect } from "../../../../../components/core/form/FormSelect"
import { FormCheckbox } from "../../../../../components/core/form/FormCheckbox"
import TimeFilter from "@/components/common/TimeFilter"
import type { TimePreset } from "@/components/common/chat/conversation-filter/types"
import type { GetAllProductsParams, ProductCategory } from "@/features/products"

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])
  return debouncedValue
}

// --- SCHEMA ---
const ProductFilterSchema = z.object({
  categoryId: z.string().optional(),
  isActive: z.string().optional(),
  outOfStock: z.boolean().optional(),
  search: z.string().optional(),
  unit: z.string().optional(),
  taxName: z.string().optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
})

type FilterFormValues = z.infer<typeof ProductFilterSchema>

interface ProductFilterProps {
  filters: GetAllProductsParams
  onUpdate: (newFilters: Partial<GetAllProductsParams>) => void
  onReset: () => void
  categories: ProductCategory[]
}

export default function ProductFilter({ filters, onUpdate, onReset, categories }: ProductFilterProps) {
  const methods = useForm<FilterFormValues>({
    resolver: zodResolver(ProductFilterSchema),
    defaultValues: {
      categoryId: filters.categoryId || "",
      isActive: filters.isActive !== undefined ? String(filters.isActive) : "",
      outOfStock: filters.outOfStock || false,
      search: filters.search || "",
      unit: filters.unit || "",
      taxName: filters.taxName || "",
      fromDate: filters.fromDate || "",
      toDate: filters.toDate || "",
    },
  })

  const { control, setValue, reset } = methods

  useEffect(() => {
    reset({
      categoryId: filters.categoryId || "",
      isActive: filters.isActive !== undefined ? String(filters.isActive) : "",
      outOfStock: filters.outOfStock || false,
      search: filters.search || "",
      unit: filters.unit || "",
      taxName: filters.taxName || "",
      fromDate: filters.fromDate || "",
      toDate: filters.toDate || "",
    })
  }, [filters, reset])

  const formValues = useWatch({ control })
  const debouncedFormValues = useDebounce(formValues, 500)

  useEffect(() => {
    const values = debouncedFormValues as FilterFormValues
    if (!values) return

    const payload: Partial<GetAllProductsParams> = {
      categoryId: values.categoryId || undefined,
      isActive: (values.isActive === "true" || values.isActive === "false")? values.isActive === "true": undefined,
      outOfStock: values.outOfStock || false,
      search: values.search || undefined,
      unit: values.unit || undefined,
      taxName: values.taxName || undefined,
      fromDate: values.fromDate || undefined,
      toDate: values.toDate || undefined,
    }

    onUpdate(payload)
  }, [debouncedFormValues, onUpdate])

  const handleTimeRangeChange = (preset: TimePreset, from: Date | null, to: Date | null) => {
    const formatDate = (date: Date | null) => {
        if (!date) return ""
        const year = date.getFullYear()
        const month = String(date.getMonth() + 1).padStart(2, "0")
        const day = String(date.getDate()).padStart(2, "0")
        return `${year}-${month}-${day}`
    }
    setValue("fromDate", formatDate(from))
    setValue("toDate", formatDate(to))
  }

  const selectedFromDate = useMemo(() => formValues.fromDate ? new Date(formValues.fromDate) : null, [formValues.fromDate])
  const selectedToDate = useMemo(() => formValues.toDate ? new Date(formValues.toDate) : null, [formValues.toDate])
  const selectedPreset = useMemo(() => (formValues.fromDate && formValues.toDate ? "custom" : null), [formValues.fromDate, formValues.toDate])

  return (
    <Form form={methods} onSubmit={() => {}} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 items-end">
        
        <div>
          <FormSelect
            name="categoryId"
            label="Danh mục"
            placeholder="Tất cả danh mục"
            options={categories}
            getLabel={(c) => c.name}
            getValue={(c) => c.id}
            
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            dropdownClassName="!min-w-[200px]"
            optionTextClassName="!text-xs"
            usePortal={true}
          />
        </div>

        <div>
          <FormSelect
            name="isActive"
            label="Trạng thái"
            placeholder="Tất cả trạng thái"
            options={[
              { value: 'true', label: 'Hoạt động' },
              { value: 'false', label: 'Tạm dừng' }
            ]}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            
            buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-auto w-full !text-xs"
            labelTextClassName="!text-xs"
            usePortal={true}
          />
        </div>

        <div className="flex flex-col">
            <div className="bg-white border border-gray-200 rounded-md h-[36px] px-3 flex items-center w-full">
                <div className="-mt-6 w-full">
                    <FormCheckbox 
                        name="outOfStock" 
                        label="Hết hàng (SL=0)" 
                    />
                </div>
            </div>
        </div>

        <div className="xl:col-span-2 flex flex-col">
           <div className="flex gap-2 w-full items-center h-[36px]">
                <div className="flex-1 min-w-0 h-full">
                    <TimeFilter
                        selectedPreset={selectedPreset}
                        selectedFromDate={selectedFromDate}
                        selectedToDate={selectedToDate}
                        onTimeRangeChange={handleTimeRangeChange}
                        buttonClassName="!py-1.5 !px-3 !min-h-[36px] !h-full w-full !text-xs"
                        position="right"
                    />
                </div>
                
                <button
                        type="button"
                        onClick={onReset}
                        className="h-[36px] w-[36px] flex-shrink-0 flex items-center justify-center rounded border border-gray-200 bg-white text-gray-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-all"
                        title="Làm mới bộ lọc"
                    >
                        <LuRotateCcw size={14} />
                    </button>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="w-full">
          <FormInput
            name="search"
            placeholder="Tìm theo tên sản phẩm, mã sản phẩm..."
            className="w-full !text-xs !h-[36px] !bg-white !border !border-gray-200 !rounded !px-3"
          />
        </div>

        <div className="w-full">
           <FormInput
            name="unit"
            placeholder="Tìm theo đơn vị tính (Cái, Hộp...)"
            className="w-full !text-xs !h-[36px] !bg-white !border !border-gray-200 !rounded !px-3"
          />
        </div>

        <div className="w-full">
           <FormInput
            name="taxName"
            placeholder="Tìm theo tên thuế..."
            className="w-full !text-xs !h-[36px] !bg-white !border !border-gray-200 !rounded !px-3"
          />
        </div>
      </div>
    </Form>
  )
}
