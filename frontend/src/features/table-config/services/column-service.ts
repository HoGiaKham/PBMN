import { buildQueryParams, httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/types"
import { FilterColumnRequestDto } from "../dto/filter-column-request.dto"
import { UpsertColumnDto } from "../dto/upsert-column.dto"
import { ColumnDef, ColumnGroup } from "../types"

/* =========================================================
 * COLUMN GROUPS (GET only)
 * =======================================================*/

/**
 * Lấy danh sách nhóm cột (ColumnGroup).
 *
 * @returns Promise<ColumnGroup[]>
 *
 * @behavior
 *  - Gọi GET /column-groups
 *  - Có thể truyền filter cơ bản (name, code, page, limit) nếu backend hỗ trợ.
 *
 * @example
 * const groups = await getColumnGroups();
 */
export async function getColumnGroups(data?: {
  name?: string
  code?: string
  page?: number
  limit?: number
}): Promise<{ data: ColumnGroup[]; page: number; limit: number; total: number }> {
  const query = buildQueryParams(data || {})
  return httpRequest("/column-groups", { method: "GET", query })
}

/**
 * Lấy chi tiết 1 nhóm cột theo id.
 *
 * @example
 * const group = await getColumnGroupById(5);
 */
export async function getColumnGroupById(id: number): Promise<ColumnGroup | null> {
  return httpRequest(`/column-groups/${id}`, { method: "GET" })
}

/* =========================================================
 * COLUMNS (CRUD)
 * =======================================================*/

/**
 * Lấy danh sách ColumnDef có phân trang + filter.
 *
 * @returns Promise<{ data: ColumnDef[]; page: number; limit: number; total: number }>
 *
 * @behavior
 *  - Gọi GET /columns?key=&label=&groupId=&format=&source=&page=&limit=
 *  - Backend trả về { data, page, limit, total }
 *
 * @example
 * const res = await getColumns({ page: 1, limit: 20, key: "name" });
 */
export async function getColumns(
  filter: FilterColumnRequestDto,
): Promise<{ data: ColumnDef[]; page: number; limit: number; total: number }> {
  const query = buildQueryParams(filter)
  return httpRequest("/columns", { method: "GET", query })
}

/**
 * Lấy chi tiết một cột.
 *
 * @example
 * const col = await getColumnById(10);
 */
export async function getColumnById(id: number): Promise<ColumnDef> {
  return httpRequest(`/columns/${id}`, { method: "GET" })
}

/**
 * Tạo mới một cột.
 *
 * @param payload - UpsertColumnDto (key, label, description?, format, source, defaultWidth, groupId)
 * @returns Promise<ColumnDef>
 *
 * @throws {HttpError} - Nếu key trùng (unique) hoặc groupId không hợp lệ.
 *
 * @example
 * const created = await createColumn({
 *   key: "user_email",
 *   label: "Email",
 *   format: "TEXT",
 *   source: "INTERNAL",
 *   defaultWidth: 160,
 *   groupId: 1,
 * });
 */
export async function createColumn(payload: UpsertColumnDto): Promise<ColumnDef> {
  return httpRequest("/columns", { method: "POST", body: payload })
}

/**
 * Cập nhật một cột theo id.
 *
 * @param id - ID cột
 * @param payload - UpsertColumnDto
 * @returns Promise<ColumnDef>
 *
 * @example
 * const updated = await updateColumn(12, { ...payload, label: "User Email" });
 */
export async function updateColumn(id: number, payload: UpsertColumnDto): Promise<ColumnDef> {
  return httpRequest(`/columns/${id}`, { method: "PUT", body: payload })
}

/**
 * Xoá một cột theo id.
 *
 * @param id - ID cần xoá
 * @returns Promise<{ success: boolean }>
 *
 * @example
 * await deleteColumn(12);
 */
export async function deleteColumn(id: number): Promise<HttpResult> {
  return httpRequest(`/columns/${id}`, { method: "DELETE" })
}
