import { useQuery } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server" // Hoặc config query client của bạn
import { getStockIssueById, getStockIssues } from "../services/stock-issue-service"
import type { GetStockIssuesParams } from "../types/stock-issue.types"

// Hook lấy danh sách
export const useStockIssuesQuery = (params: GetStockIssuesParams) => {
  return useQuery({
    queryKey: ["stock-issues", params],
    queryFn: () => getStockIssues(params),
    ...queryClientParams, // Giữ cached time config của dự án
  })
}

// Hook lấy chi tiết
export const useStockIssueDetailQuery = (id: string | null) => {
  return useQuery({
    queryKey: ["stock-issue-detail", id],
    queryFn: () => getStockIssueById(id!),
    enabled: !!id, // Chỉ fetch khi có ID
    ...queryClientParams,
  })
}