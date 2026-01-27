"use client"

import Button from "@/components/common/button/Button"
import Modal from "@/components/common/modal/Modal"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { Form, FormInput, FormField } from "@/components/core/form"
import { employeeFormSchema, type EmployeeFormData } from "@/features/employee/schemas/employee-form.schema"
import type { Employee } from "@/features/employee"
import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"

interface EmployeeFormModalProps {
  open: boolean
  employee?: Employee | null
  onClose: () => void
  onSubmit: (data: EmployeeFormData) => void
  isSubmitting?: boolean
}

export default function EmployeeFormModal({
  open,
  employee,
  onClose,
  onSubmit,
  isSubmitting = false,
}: EmployeeFormModalProps) {
  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      code: "",
      fullName: "",
      email: "",
      phone: "",
      address: "",
      isActive: true,
    },
  })

  const { reset } = form

  // Reset form when employee changes
  useEffect(() => {
    if (employee) {
      reset({
        code: employee.code,
        fullName: employee.fullName,
        email: employee.email || "",
        phone: employee.phone || "",
        address: employee.address || "",
        isActive: employee.isActive,
      })
    } else {
      reset({
        code: "",
        fullName: "",
        email: "",
        phone: "",
        address: "",
        isActive: true,
      })
    }
  }, [employee, reset])

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={employee ? "Chỉnh sửa nhân viên" : "Tạo nhân viên mới"}
    >
      <Form form={form} onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-4">
          <FormInput
            name="code"
            label="Mã nhân viên"
            required
          />

          <FormInput
            name="fullName"
            label="Họ và tên"
            required
          />

          <FormInput
            name="email"
            label="Email"
            type="email"
          />

          <FormInput
            name="phone"
            label="Số điện thoại"
          />

          <FormInput
            name="address"
            label="Địa chỉ"
          />

          <FormField<boolean>
            name="isActive"
            render={({ value, onChange }) => (
              <div>
                <ToggleSwitch
                  id="isActive"
                  name="isActive"
                  checked={value}
                  onChange={onChange}
                  label="Trạng thái hoạt động"
                />
              </div>
            )}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-line">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Đang lưu..." : employee ? "Cập nhật" : "Tạo mới"}
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
