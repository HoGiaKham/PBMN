import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types" 
import { GetFilesDto } from "../dto/get-files.dto"
import { UploadFile } from "../types/upload-file"

// [GET] /files
export async function getFiles(
  params: Partial<GetFilesDto> = {},
): Promise<PaginatedResult<UploadFile>> {
  const query = buildQueryParams(params)
  return httpRequest(`/files`, { method: "GET", query })
}

// [GET] /files/:id
export async function getFile(id: number): Promise<UploadFile> {
  return httpRequest(`/files/${id}`, { method: "GET" })
}

// [DELETE] /files/:id
export async function deleteFile(id: number): Promise<{ success: boolean }> {
  return httpRequest(`/files/${id}`, { method: "DELETE" })
}
