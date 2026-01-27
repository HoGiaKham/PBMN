import { useMutation, useQueryClient } from "@tanstack/react-query"
import { EMPLOYEE_FLOW_COMMISSIONS_KEY } from "@/lib/constants"
import {
  createEmployeeFlowCommission,
  updateEmployeeFlowCommission,
  deleteEmployeeFlowCommission,
} from "../services/employee-flow-commission.service"
import type {
  CreateEmployeeFlowCommissionDto,
  UpdateEmployeeFlowCommissionDto,
} from "../dto"
import { showToast } from "@/components/common/ToastMessage"

/**
 * Hook mutation để tạo employee flow commission mới
 */
export function useCreateEmployeeFlowCommissionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateEmployeeFlowCommissionDto) =>
      createEmployeeFlowCommission(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_FLOW_COMMISSIONS_KEY] })
      showToast({
        status: "success",
        title: "Tạo cấu hình hoa hồng thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Tạo cấu hình hoa hồng thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}

/**
 * Hook mutation để cập nhật employee flow commission
 */
export function useUpdateEmployeeFlowCommissionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: UpdateEmployeeFlowCommissionDto
    }) => updateEmployeeFlowCommission(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_FLOW_COMMISSIONS_KEY] })
      showToast({
        status: "success",
        title: "Cập nhật cấu hình hoa hồng thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Cập nhật cấu hình hoa hồng thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}

/**
 * Hook mutation để xóa employee flow commission
 */
export function useDeleteEmployeeFlowCommissionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => deleteEmployeeFlowCommission(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMPLOYEE_FLOW_COMMISSIONS_KEY] })
      showToast({
        status: "success",
        title: "Xóa cấu hình hoa hồng thành công",
      })
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Xóa cấu hình hoa hồng thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}
