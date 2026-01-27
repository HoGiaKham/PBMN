"use client"

import Button from "@/components/common/button/Button"
import Modal from "@/components/common/modal/Modal"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { Form, FormInput, FormField, FormSelect, FormNumber } from "@/components/core/form"
import {
  employeeFlowCommissionFormSchema,
  type EmployeeFlowCommissionFormData,
} from "@/features/telesales/schemas/employee-flow-commission-form.schema"
import type { EmployeeFlowCommission } from "@/features/telesales/types/employee-flow-commission.type"
import { CommissionType } from "@/features/telesales/types/employee-flow-commission.type"
import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useMemo } from "react"
import { useForm } from "react-hook-form"
import { useEmployeesQuery } from "@/features/employee"
import { useTelesalesFlowAssignmentsQuery } from "@/features/telesales/queries/useTelesalesFlowAssignmentQuery"

interface EmployeeFlowCommissionFormModalProps {
  open: boolean
  commission?: EmployeeFlowCommission | null
  onClose: () => void
  onSubmit: (data: EmployeeFlowCommissionFormData) => void
  isSubmitting?: boolean
}

export default function EmployeeFlowCommissionFormModal({
  open,
  commission,
  onClose,
  onSubmit,
  isSubmitting = false,
}: EmployeeFlowCommissionFormModalProps) {
  // Fetch employees and flows for dropdowns
  const { data: employeesData } = useEmployeesQuery({
    page: 1,
    limit: 1000,
    isActive: true,
  })
  const { data: flowsData } = useTelesalesFlowAssignmentsQuery()

  const employeeOptions = useMemo(() => {
    return employeesData?.data || []
  }, [employeesData])

  const flowOptions = useMemo(() => {
    return flowsData || []
  }, [flowsData])

  const commissionTypeOptions = useMemo(
    () => [
      { value: CommissionType.PERCENTAGE, label: "Phần trăm (%)" },
      { value: CommissionType.TOTAL_ORDERS, label: "Tổng đơn (VNĐ)" },
    ],
    [],
  )

  const form = useForm<EmployeeFlowCommissionFormData>({
    resolver: zodResolver(employeeFlowCommissionFormSchema),
    defaultValues: {
      employeeId: "",
      flowId: "",
      commissionType: CommissionType.PERCENTAGE,
      commissionValue: 0,
      kpiConfig: null,
      isActive: true,
      notes: "",
    },
  })

  const { reset, watch } = form
  const commissionType = watch("commissionType")

  // Reset form when commission changes
  useEffect(() => {
    if (commission) {
      reset({
        employeeId: commission.employeeId,
        flowId: commission.flowId,
        commissionType: commission.commissionType,
        commissionValue: commission.commissionValue,
        kpiConfig: commission.kpiConfig || null,
        isActive: commission.isActive,
        notes: commission.notes || "",
      })
    } else {
      reset({
        employeeId: "",
        flowId: "",
        commissionType: CommissionType.PERCENTAGE,
        commissionValue: 0,
        kpiConfig: null,
        isActive: true,
        notes: "",
      })
    }
  }, [commission, reset])

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={commission ? "Chỉnh sửa cấu hình hoa hồng" : "Tạo cấu hình hoa hồng mới"}
    >
      <Form form={form} onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-4">
          <FormSelect
            name="employeeId"
            label="Nhân viên"
            options={employeeOptions}
            getLabel={(opt) => `${opt.code} - ${opt.fullName}`}
            getValue={(opt) => opt.id}
            placeholder="Chọn nhân viên"
            disabled={!!commission}
          />

          <FormSelect
            name="flowId"
            label="Flow"
            options={flowOptions}
            getLabel={(opt) => opt.name}
            getValue={(opt) => opt.id}
            placeholder="Chọn flow"
            disabled={!!commission}
          />

          <FormSelect
            name="commissionType"
            label="Loại hoa hồng"
            options={commissionTypeOptions}
            getLabel={(opt) => opt.label}
            getValue={(opt) => opt.value}
            placeholder="Chọn loại hoa hồng"
          />

          <FormNumber
            name="commissionValue"
            label={
              commissionType === CommissionType.PERCENTAGE
                ? "Phần trăm hoa hồng (%)"
                : "Giá trị hoa hồng (VNĐ)"
            }
          />

          <FormInput
            name="notes"
            label="Ghi chú"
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
            {isSubmitting ? "Đang lưu..." : commission ? "Cập nhật" : "Tạo mới"}
          </Button>
        </div>
      </Form>
    </Modal>
  )
}
