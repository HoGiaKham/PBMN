"use client"

import { useEffect } from "react"
import { useForm, type Resolver, type UseFormReturn } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
// 1. Thay thế sonner bằng showToast của dự án
import { showToast } from "@/components/common/ToastMessage"

import Modal from "@/components/common/modal/Modal"
import Button from "@/components/common/button/Button"
import { Form } from "@/components/core/form/Form"
import { FormInput } from "@/components/core/form/FormInput"
import { FormCheckbox } from "@/components/core/form/FormCheckbox"

// Features
import { 
  createWarehouse, 
  updateWarehouse, 
  WarehouseStatus,
  type Warehouse,
  type CreateWarehouseDto 
} from "@/features/inventory"

// --- 1. Schema Validation (Zod) ---
const warehouseSchema = z.object({
  code: z
    .string()
    .min(1, "Mã kho không được để trống")
    .max(50, "Mã kho tối đa 50 ký tự")
    .regex(/^[a-zA-Z0-9_-]+$/, "Mã kho chỉ chứa chữ, số, gạch ngang/dưới"),
  name: z.string().min(1, "Tên kho không được để trống").max(255),
  address: z.string().min(1, "Địa chỉ không được để trống"),
  phoneNumber: z.string().max(20, "SĐT tối đa 20 ký tự").optional(),
  isActive: z.boolean().default(true),
})

type FormValues = z.infer<typeof warehouseSchema>

// --- 2. Component Props ---
interface Props {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  warehouse?: Warehouse | null
}

export default function WarehouseModal({ isOpen, onClose, onSuccess, warehouse }: Props) {
  const isEditMode = !!warehouse

  const form = useForm<FormValues>({
    resolver: zodResolver(warehouseSchema) as Resolver<FormValues>,
    defaultValues: {
      code: "",
      name: "",
      address: "",
      phoneNumber: "",
      isActive: true,
    },
  })

  useEffect(() => {
    if (isOpen) {
      form.reset({
        code: warehouse?.code || "",
        name: warehouse?.name || "",
        address: warehouse?.address || "",
        phoneNumber: warehouse?.phoneNumber || "",
        isActive: warehouse ? warehouse.status === WarehouseStatus.ACTIVE : true,
      })
    }
  }, [isOpen, warehouse, form])

  // --- 4. Handle Submit ---
  const handleSubmit = async (values: FormValues) => {
    try {
      const dto: CreateWarehouseDto = {
        code: values.code,
        name: values.name,
        address: values.address,
        phoneNumber: values.phoneNumber,
        status: values.isActive ? WarehouseStatus.ACTIVE : WarehouseStatus.INACTIVE,
      }

      if (isEditMode && warehouse) {
        await updateWarehouse(warehouse.id, dto)
        // 2. Sửa thông báo thành công cho Update
        showToast({
            status: "success",
            title: "Cập nhật kho hàng thành công",
        })
      } else {
        await createWarehouse(dto)
        // 3. Sửa thông báo thành công cho Create
        showToast({
            status: "success",
            title: "Tạo kho hàng mới thành công",
        })
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      console.error(error)
      // 4. Sửa thông báo lỗi
      showToast({
          status: "failed",
          title: isEditMode ? "Cập nhật thất bại" : "Tạo mới thất bại",
          content: error?.message || "Có lỗi xảy ra, vui lòng thử lại",
      })
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? `Cập nhật kho: ${warehouse?.code}` : "Thêm mới kho hàng"}
    >
      <Form 
        form={form as UseFormReturn<FormValues>} 
        onSubmit={handleSubmit} 
        className="p-5 flex flex-col gap-5 min-w-[350px] md:min-w-[600px]"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormInput 
            name="code" 
            label="Mã kho" 
            placeholder="VD: WH-HN-01"
            disabled={isEditMode}
            required 
          />
          <FormInput 
            name="name" 
            label="Tên kho" 
            placeholder="VD: Kho Tổng..." 
            required 
          />
        </div>

        <FormInput 
          name="phoneNumber" 
          label="Số điện thoại liên hệ" 
          placeholder="VD: 0912..." 
        />

        <FormInput 
          name="address" 
          label="Địa chỉ chi tiết" 
          placeholder="Số nhà, tên đường, phường/xã..." 
          required 
        />

        <FormCheckbox 
          name="isActive" 
          label="Đang hoạt động" 
        />

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100 mt-2">
          <Button 
            type="button" 
            variant="outline" 
            onClick={onClose}
            disabled={form.formState.isSubmitting}
          >
            Hủy bỏ
          </Button>
          <Button 
            type="submit" 
            variant="primary"
            disabled={form.formState.isSubmitting}
          >
            {isEditMode ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </Form>
    </Modal>
  )
}