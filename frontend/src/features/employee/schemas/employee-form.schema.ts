import { z } from "zod"

export const employeeFormSchema = z.object({
  code: z.string().min(1, "Vui lòng nhập mã nhân viên").max(50, "Mã nhân viên không được quá 50 ký tự"),
  fullName: z.string().min(1, "Vui lòng nhập họ và tên").max(255, "Họ và tên không được quá 255 ký tự"),
  email: z.string().email("Email không hợp lệ").optional().or(z.literal("")),
  phone: z.string().max(20, "Số điện thoại không được quá 20 ký tự").optional().or(z.literal("")),
  address: z.string().optional(),
  isActive: z.boolean(),
})

export type EmployeeFormData = z.infer<typeof employeeFormSchema>
