import { z } from "zod"
import { CommissionType } from "../types/employee-flow-commission.type"

export const employeeFlowCommissionFormSchema = z.object({
  employeeId: z.string().min(1, "Vui lòng chọn nhân viên"),
  flowId: z.string().min(1, "Vui lòng chọn flow"),
  commissionType: z.nativeEnum(CommissionType, {
    required_error: "Vui lòng chọn loại hoa hồng",
    invalid_type_error: "Vui lòng chọn loại hoa hồng",
  }),
  commissionValue: z
    .number()
    .min(0, "Giá trị hoa hồng phải lớn hơn hoặc bằng 0")
    .max(1000000000, "Giá trị hoa hồng quá lớn"),
  kpiConfig: z
    .object({
      minOrders: z.number().min(0).optional(),
      minRevenue: z.number().min(0).optional(),
      targetOrders: z.number().min(0).optional(),
      targetRevenue: z.number().min(0).optional(),
      bonusRate: z.number().min(0).max(100).optional(),
    })
    .optional()
    .nullable(),
  isActive: z.boolean(),
  notes: z.string().optional().nullable(),
})

export type EmployeeFlowCommissionFormData = z.infer<
  typeof employeeFlowCommissionFormSchema
>
