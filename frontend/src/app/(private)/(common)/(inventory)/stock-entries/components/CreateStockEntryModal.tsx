"use client"

import { useEffect, useMemo } from "react"
import { useForm, useFieldArray, type UseFormReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { LuPlus, LuTrash2, LuCalculator } from "react-icons/lu"
import { useMutation, useQueryClient } from "@tanstack/react-query"

// Components
import Modal from "@/components/common/modal/Modal"
import Button from "@/components/common/button/Button"
import { Form } from "@/components/core/form/Form"
import { FormInput } from "@/components/core/form/FormInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import { formatViCurrency } from "@/lib/server"

// Features
import { 
  createStockEntry, 
  useWarehousesQuery, 
  StockEntryType, 
  WarehouseStatus
} from "@/features/inventory"
import ProductSearchDropdown from "@/features/inventory/components/ProductSearchDropdown"

// --- Schema Validation ---
const entrySchema = z.object({
  warehouseId: z.string().min(1, "Vui lòng chọn kho nhập"),
  type: z.nativeEnum(StockEntryType),
  note: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1, "Vui lòng chọn sản phẩm"), 
    // z.coerce giúp tự động chuyển chuỗi từ input thành số
    quantity: z.coerce.number().min(1, "SL phải > 0"), 
    price: z.coerce.number().min(0, "Giá không được âm"),
  })).min(1, "Phiếu nhập phải có ít nhất 1 sản phẩm"),
})

type FormValues = z.infer<typeof entrySchema>

interface Props {
  isOpen: boolean
  onClose: () => void
}

export default function CreateStockEntryModal({ isOpen, onClose }: Props) {
  const queryClient = useQueryClient()

  // Query danh sách kho
  const { data: warehouseData } = useWarehousesQuery({ 
    page: 1, limit: 100, status: WarehouseStatus.ACTIVE 
  })

  // Options cho kho
  const warehouseOptions = useMemo(() => 
    warehouseData?.data?.map(w => ({ label: w.name, value: w.id })) || [], 
  [warehouseData])

  // Options cho loại phiếu
  const typeOptions = [
    { label: "Nhập hàng mua mới", value: StockEntryType.IMPORT },
    { label: "Nhập hàng hoàn trả", value: StockEntryType.RETURN },
    { label: "chuyển kho", value: StockEntryType.TRANSFER },
  ]

  const form = useForm<FormValues>({
    // 👇 FIX LỖI TYPE Ở ĐÂY: Thêm 'as any' để bỏ qua xung đột type của coerce
    resolver: zodResolver(entrySchema) as any,
    defaultValues: {
      warehouseId: "",
      type: StockEntryType.IMPORT,
      note: "",
      items: [{ productId: "", quantity: 1, price: 0 }]
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  })

  useEffect(() => {
    if (isOpen) form.reset()
  }, [isOpen, form])

  const mutation = useMutation({
    mutationFn: createStockEntry,
    onSuccess: () => {
      showToast({ status: "success", title: "Tạo phiếu nhập kho thành công" })
      queryClient.invalidateQueries({ queryKey: ["stock-entries"] })
      queryClient.invalidateQueries({ queryKey: ["warehouse-stocks"] })
      onClose()
    },
    onError: (error: any) => {
      showToast({ status: "failed", title: "Lỗi tạo phiếu", content: error?.message })
    }
  })

  const handleSubmit = (values: FormValues) => {
    mutation.mutate(values)
  }

  // Debug function: Bắt lỗi validation để hiển thị
  const handleError = (errors: any) => {
    console.error("❌ Form Validation Errors:", errors);
    showToast({ 
      status: "failed", 
      title: "Dữ liệu chưa hợp lệ", 
      content: "Vui lòng kiểm tra lại các trường báo đỏ" 
    });
  }

  const watchItems = form.watch("items")
  const totalAmount = watchItems.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.price || 0)), 0)

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose} 
      title="Tạo phiếu nhập kho mới"
    >
      <div className="w-full md:min-w-[900px]"> 
        <Form 
          form={form as UseFormReturn<any>} 
          // 👇 Cập nhật onSubmit để bắt cả trường hợp lỗi
          onSubmit={(e) => form.handleSubmit(handleSubmit, handleError)(e)} 
          className="p-5 space-y-5"
        >
          
          {/* Header Form */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-slate-50 rounded-lg border border-line">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Kho nhập hàng <span className="text-red-500">*</span>
              </label>
              <DefaultSelectDropdown 
                 options={warehouseOptions}
                 value={form.watch("warehouseId")}
                 onChange={(opt) => form.setValue("warehouseId", opt.value)}
                 getLabel={(opt) => opt.label}
                 getValue={(opt) => opt.value}
                 placeholder="-- Chọn kho --"
                 usePortal={true}
              />
              {form.formState.errors.warehouseId && (
                <p className="text-xs text-red-500 mt-1">{form.formState.errors.warehouseId.message}</p>
              )}
            </div>

            <div>
               <label className="text-sm font-medium text-slate-700 mb-1 block">Loại phiếu nhập</label>
               <DefaultSelectDropdown 
                 options={typeOptions}
                 value={form.watch("type")}
                 onChange={(opt) => form.setValue("type", opt.value)}
                 getLabel={(opt) => opt.label}
                 getValue={(opt) => opt.value}
                 placeholder="Chọn loại phiếu"
                 usePortal={true}
              />
            </div>

            <div className="col-span-1 md:col-span-2">
              <FormInput name="note" label="Ghi chú / Lý do nhập" placeholder="VD: Nhập hàng lô tháng 1..." />
            </div>
          </div>

          {/* Dynamic Items List */}
          <div>
            <div className="flex justify-between items-end mb-2">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <LuCalculator /> Chi tiết sản phẩm
              </h3>
              <Button 
                type="button" 
                variant="outline" 
                size="sm" 
                onClick={() => append({ productId: "", quantity: 1, price: 0 })}
              >
                <LuPlus size={16} /> Thêm dòng
              </Button>
            </div>

            <div className="border border-line rounded-lg overflow-visible"> 
              <table className="w-full text-sm text-left min-w-[700px]">
                <thead className="bg-slate-100 text-slate-700 font-semibold">
                  <tr>
                    <th className="p-3 w-[45%]">Sản phẩm</th>
                    <th className="p-3 w-[15%] text-center">Số lượng</th>
                    <th className="p-3 w-[25%] text-right">Đơn giá nhập</th>
                    <th className="p-3 w-[15%] text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {fields.map((field, index) => (
                    <tr key={field.id} className="bg-white align-top">
                      <td className="p-2 relative">
                        <ProductSearchDropdown 
                          value={form.watch(`items.${index}.productId`)}
                          onChange={(product) => {
                            if (product) {
                              form.setValue(`items.${index}.productId`, product.id)
                              const currentPrice = form.getValues(`items.${index}.price`)
                              if (!currentPrice || currentPrice === 0) {
                                form.setValue(`items.${index}.price`, Number(product.price) || 0)
                              }
                            } else {
                              form.setValue(`items.${index}.productId`, "")
                              form.setValue(`items.${index}.price`, 0)
                            }
                          }}
                          error={!!form.formState.errors.items?.[index]?.productId}
                        />
                        {form.formState.errors.items?.[index]?.productId && (
                          <p className="text-xs text-red-500 mt-1 ml-1">
                            {form.formState.errors.items[index]?.productId?.message}
                          </p>
                        )}
                      </td>

                      <td className="p-2">
                        <FormInput 
                          name={`items.${index}.quantity`} 
                          type="number" 
                          className="mb-0 text-center"
                          min={1}
                        />
                      </td>
                      <td className="p-2">
                        <FormInput 
                          name={`items.${index}.price`} 
                          type="number" 
                          className="mb-0 text-right"
                          min={0}
                        />
                      </td>
                      <td className="p-2 text-center">
                        {fields.length > 1 && (
                          <button 
                            type="button" 
                            onClick={() => remove(index)}
                            className="text-red-500 hover:bg-red-50 p-2 rounded transition-colors"
                          >
                            <LuTrash2 size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="flex justify-end mt-3 text-right">
              <div>
                <span className="text-slate-500 text-sm mr-4">Tổng tiền dự tính:</span>
                <span className="text-lg font-bold text-primary">{formatViCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t border-line">
            <Button type="button" variant="outline" onClick={onClose}>Đóng</Button>
            <Button type="submit" variant="primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Đang xử lý..." : "Hoàn tất nhập kho"}
            </Button>
          </div>
        </Form>
      </div>
    </Modal>
  )
}