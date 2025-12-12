import { buildQueryParams, httpRequest } from "@/lib/server"
import type { CreateAdsBatchDto } from "../dto"
import type { AdBatch, BatchResponse } from "../types"
import type { PaginatedResult } from "@/lib/shared/types"

/**
 * Tạo batch mới
 */
export async function createBatch(body: CreateAdsBatchDto): Promise<BatchResponse> {
  return httpRequest("/facebook/ads-creator/batches", { method: "POST", body })
}

/**
 * Lấy danh sách batches có phân trang
 */
export async function getBatches(params?: {
  page?: number
  limit?: number
}): Promise<PaginatedResult<AdBatch>> {
  const query = buildQueryParams(params ?? {})
  return httpRequest(`/facebook/ads-creator/batches`, { method: "GET", query })
}

/**
 * Lấy thông tin batch theo id
 */
export async function getBatch(batchId: string): Promise<AdBatch> {
  return httpRequest(`/facebook/ads-creator/batches/${batchId}`, { method: "GET" })
}
