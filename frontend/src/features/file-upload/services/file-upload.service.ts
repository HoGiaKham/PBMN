import { buildQueryParams, httpRequest } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import type { GetFilesDto } from "../dto/get-files.dto"
import type { UploadFile } from "../types/upload-file"

// [GET] /files
export async function getFiles(
  params: Partial<GetFilesDto> = {},
): Promise<PaginatedResult<UploadFile>> {
  const query = buildQueryParams(params)
  return httpRequest(`/files`, { method: "GET", query })
}

// [GET] /files/:id
export async function getFile(id: string): Promise<UploadFile> {
  return httpRequest(`/files/${id}`, { method: "GET" })
}

// [DELETE] /files/:id
export async function deleteFile(id: string): Promise<{ success: boolean }> {
  return httpRequest(`/files/${id}`, { method: "DELETE" })
}
