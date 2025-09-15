import { httpRequest } from "@/lib/server"
import { CreateAdsBatchDto } from "../dto"
import { BatchResponse } from "../types"

/**
 * Tạo batch mới
 */
export async function createBatch(dto: CreateAdsBatchDto): Promise<BatchResponse> {
  return httpRequest("/facebook/ads-creator/batches", {
    method: "POST",
    body: dto,
  })
}

/**
 * Lấy thông tin batch theo id
 */
export async function getBatch(batchId: number) {
  return httpRequest(`/facebook/ads-creator/batches/${batchId}`, { method: "GET" })
}
