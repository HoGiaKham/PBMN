import { useMutation, useQueryClient } from "@tanstack/react-query"
import { processOrderConversion } from "../services/order.service"
import { ORDERS_KEY, ORDERS_DETAIL_KEY, TELESALES_TASKS_KEY } from "@/lib/constants/query-key"
import { showToast } from "@/components/common/ToastMessage"

/**
 * Hook mutation để xử lý conversion order (gửi conversion event lên Facebook)
 */
export function useProcessOrderConversionMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (orderId: string) => processOrderConversion(orderId),
    onSuccess: (result) => {
      // Invalidate orders queries để refresh data
      queryClient.invalidateQueries({ queryKey: [ORDERS_KEY] })
      queryClient.invalidateQueries({ queryKey: [ORDERS_DETAIL_KEY] })
      // Invalidate telesales tasks để cập nhật order conversion metadata
      queryClient.invalidateQueries({ queryKey: [TELESALES_TASKS_KEY] })

      if (result.ok) {
        showToast({
          status: "success",
          title: "Gửi conversion thành công",
          content: "Đã gửi conversion event lên Facebook thành công",
        })
      } else {
        showToast({
          status: "failed",
          title: "Gửi conversion thất bại",
          content: result.description || result.error || "Vui lòng thử lại",
        })
      }
    },
    onError: (error: any) => {
      showToast({
        status: "failed",
        title: "Gửi conversion thất bại",
        content: error?.message || "Vui lòng thử lại",
      })
    },
  })
}
