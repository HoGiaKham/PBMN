import { useMutation, useQueryClient } from "@tanstack/react-query"
import { EMPLOYEES_KEY } from "@/lib/constants"
import { createEmployee, updateEmployee, deleteEmployee } from "../services/employee-service"
import type { CreateEmployeeDto, UpdateEmployeeDto } from "../dto"
import { showToast } from "@/components/common/ToastMessage"

/**
 * Hook mutation để tạo employee mới
 */
export function useCreateEmployeeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateEmployeeDto) => createEmployee(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEES_KEY] })
      showToast({
        status: "success",
        title: "Tạo nhân viên thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Tạo nhân viên thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}

/**
 * Hook mutation để cập nhật employee
 */
export function useUpdateEmployeeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEmployeeDto }) =>
      updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEES_KEY] })
      showToast({
        status: "success",
        title: "Cập nhật nhân viên thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Cập nhật nhân viên thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}

/**
 * Hook mutation để xóa employee
 */
export function useDeleteEmployeeMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteEmployee(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEES_KEY] })
      showToast({
        status: "success",
        title: "Xóa nhân viên thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa nhân viên thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}
