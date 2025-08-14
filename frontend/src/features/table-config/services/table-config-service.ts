import { buildQueryParams, httpRequest } from "@/lib";
import { UpsertTableConfigDto } from "../dto/upsert-table-config.dto";
import {
  ColumnGroup,
  ColumnOption,
  TableConfig,
} from "../types";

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

/** Tiện ích: flatten thành các option để render dropdown v.v. */
export function toColumnOptions(groups: ColumnGroup[]): ColumnOption[] {
  return groups.flatMap((g) =>
    (g.columns ?? []).map((c) => ({
      id: c.id,
      key: c.key,
      label: c.label,
      groupCode: g.code,
      groupName: g.name,
      defaultVisible: c.defaultVisible,
      defaultWidth: c.defaultWidth,
    })),
  );
}
