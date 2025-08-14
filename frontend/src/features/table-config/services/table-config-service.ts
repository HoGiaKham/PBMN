import { buildQueryParams, httpRequest } from "@/lib";
import { UpsertTableConfigDto } from "../dto/upsert-table-config.dto";
import { ColumnGroup, TableConfig } from "../types";

/** Lấy metadata: ColumnGroup + Columns bên trong */
export async function getColumnGroupsWithColumns(): Promise<ColumnGroup[]> {
  const query = buildQueryParams({ withColumns: true });
  return httpRequest("/table-config/metadata", { method: "GET", query });
}

/** Lấy tất cả table-configs (BE cần hỗ trợ GET /table-config/configs) */
export async function getAllTableConfigs(): Promise<TableConfig[]> {
  return httpRequest("/table-config/configs", { method: "GET" });
}

/** Chi tiết, tạo, cập nhật, xoá — giữ nguyên nếu bạn cần dùng */
export async function getTableConfig(id: number): Promise<TableConfig> {
  return httpRequest(`/table-config/configs/${id}`, { method: "GET" });
}

export async function createTableConfig(payload: UpsertTableConfigDto): Promise<TableConfig> {
  return httpRequest("/table-config/configs", { method: "POST", body: payload });
}

export async function updateTableConfig(id: number, payload: UpsertTableConfigDto): Promise<TableConfig> {
  return httpRequest(`/table-config/configs/${id}`, { method: "PUT", body: payload });
}

export async function deleteTableConfig(id: number): Promise<{ success: boolean }> {
  return httpRequest(`/table-config/configs/${id}`, { method: "DELETE" });
}

export async function getActiveTableConfig() {
  return httpRequest('/table-config/active', { method: 'GET', });
}

export async function setActiveTableConfig(configId: number) {
  return httpRequest('/table-config/active', { method: 'PUT', body: { configId } });
}

export async function getAllowedConfigs() {
  return httpRequest('/table-config/configs/allowed', { method: 'GET' });
}