import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import type { UpsertTableConfigDto } from "../dto/upsert-table-config.dto"
import {
  type ColumnGroup,
  type MetadataOptions,
  type TableConfig,
  type TableConfigSourceEnum,
  type TableConfigWithColumnMetas,
} from "../types"

/**
 * Lấy metadata nhóm cột (ColumnGroup) kèm danh sách cột (ColumnDef) để render UI tùy chỉnh cột.
 *
 * @returns Promise<ColumnGroup[]>
 *
 * @behavior
 *  - Gọi GET /table-config/metadata?withColumns=true
 *  - Backend trả về danh sách nhóm đã sắp xếp (sortOrder, id).
 *
 * @example
 * const groups = await getColumnGroupsWithColumns();
 * // -> groups[i].columns chứa danh sách cột của nhóm đó
 */
export async function getColumnGroupsWithColumns(params: MetadataOptions): Promise<ColumnGroup[]> {
  const query = buildQueryParams(params)
  return httpRequest("/table-config/metadata", { method: "GET", query })
}

/**
 * Lấy toàn bộ danh sách cấu hình bảng (TableConfig) để người dùng có thể tùy chỉnh.
 *
 * @returns Promise<TableConfig[]>
 *
 * @behavior
 *  - Gọi GET /table-config/configs
 *  - Có thể backend lọc theo ownerId, scope... tuỳ DTO ở phía server.
 *
 * @example
 * const configs = await getAllTableConfigs();
 */
export async function getAllTableConfigs(data: {
  source: TableConfigSourceEnum
}): Promise<TableConfig[]> {
  const query = buildQueryParams(data)
  return httpRequest("/table-config/configs", { method: "GET", query })
}

/**
 * Tạo mới một cấu hình bảng.
 *
 * @param payload - UpsertTableConfigDto (name, scope, columns[], ...).
 * @returns Promise<TableConfig> - bản ghi sau khi tạo.
 *
 * @throws {HttpError} - Nếu payload không hợp lệ (vd: columns rỗng/columnId sai).
 *
 * @example
 * const created = await createTableConfig({
 *   name: "My Config",
 *   scope: "USER",
 *   columns: [{ columnId: 1, visible: true, selected: true, orderIndex: 0 }]
 * });
 */
export async function createTableConfig(payload: UpsertTableConfigDto): Promise<TableConfig> {
  return httpRequest("/table-config/configs", {
    method: "POST",
    body: payload,
  })
}

/**
 * Cập nhật một cấu hình bảng.
 *
 * @param id - ID cấu hình cần cập nhật.
 * @param payload - UpsertTableConfigDto (ghi đè name, scope, columns...).
 * @returns Promise<TableConfig> - bản ghi sau khi cập nhật.
 *
 * @throws {HttpError} - Nếu không tìm thấy config hoặc dữ liệu không hợp lệ.
 *
 * @example
 * await updateTableConfig(12, { ...payload });
 */
export async function updateTableConfig(
  id: string,
  payload: UpsertTableConfigDto,
): Promise<TableConfig> {
  return httpRequest(`/table-config/configs/${id}`, {
    method: "PUT",
    body: payload,
  })
}

/**
 * Xoá một cấu hình bảng.
 *
 * @param id - ID cấu hình cần xoá.
 * @returns Promise<{ success: boolean }>
 *
 * @throws {HttpError} - Nếu không tìm thấy config.
 *
 * @example
 * await deleteTableConfig(12);
 */
export async function deleteTableConfig(id: string): Promise<HttpResult> {
  return httpRequest(`/table-config/configs/${id}`, { method: "DELETE" })
}

/**
 * Lấy cấu hình đang được chọn (active) để render bảng cho một nguồn dữ liệu cụ thể.
 *
 * @param data - { source: string } nguồn/bối cảnh (vd: "campaigns" | "adsets" | "ads").
 * @returns Promise<TableConfig | null> - cấu hình active hoặc null nếu chưa thiết lập/hết hợp lệ.
 *
 * @behavior
 *  - Gọi GET /table-config/active?source=...
 *  - Tùy backend, có thể có cơ chế fallback về GLOBAL nếu active không hợp lệ.
 *
 * @example
 * const cfg = await getActiveTableConfig({ source: "campaigns" });
 */
export async function getActiveTableConfig(data: {
  source: TableConfigSourceEnum
}): Promise<TableConfigWithColumnMetas | null> {
  const query = buildQueryParams(data)
  return httpRequest("/table-config/active", { method: "GET", query })
}

/**
 * Lấy danh sách cấu hình được phép chọn (allowed) cho người dùng hiện tại.
 *
 * @returns Promise<TableConfig[]>
 *
 * @behavior
 *  - Gọi GET /table-config/configs/allowed
 *  - Backend thường trả các config GLOBAL và/hoặc của chính user (ownerId=userId hoặc null).
 *  - Nếu backend hỗ trợ lọc theo `source`, có thể mở rộng hàm này để truyền query: { source }.
 *
 * @example
 * const allowed = await getAllowedConfigs();
 */
export async function getAllowedConfigs(data: {
  source: TableConfigSourceEnum
}): Promise<TableConfig[]> {
  const query = buildQueryParams(data)
  return httpRequest("/table-config/configs/allowed", { method: "GET", query })
}

/**
 * Đặt/cập nhật cấu hình đang được chọn (active) để render cho một nguồn cụ thể.
 *
 * @param configId - ID TableConfig muốn đặt làm active.
 * @returns Promise<any> - thường là bản ghi active sau khi lưu, tuỳ backend.
 *
 * @behavior
 *  - Gọi PUT /table-config/active với body { configId }.
 *  - Backend sẽ xác thực quyền & tính hợp lệ (nằm trong danh sách allowed).
 *
 * @example
 * await setActiveTableConfig(42);
 */
export async function setActiveTableConfig(configId: string, source: TableConfigSourceEnum) {
  return httpRequest("/table-config/active", {
    method: "PUT",
    body: { configId, source },
  })
}
