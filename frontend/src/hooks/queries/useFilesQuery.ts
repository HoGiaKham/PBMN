import type { GetFilesDto } from "@/features/file-upload/dto/get-files.dto"
import { getFiles } from "@/features/file-upload/services/file-upload.service"
import type { UploadFile } from "@/features/file-upload/types/upload-file"
import { FILES_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy danh sách file có phân trang + filter
 */
export function useFilesQuery(
  params: Partial<GetFilesDto> = {},
): UseQueryResult<PaginatedResult<UploadFile>, Error> {
  return useQuery({
    queryKey: [FILES_KEY, params],
    queryFn: () => getFiles(params),
    ...queryClientParams,
  })
}
