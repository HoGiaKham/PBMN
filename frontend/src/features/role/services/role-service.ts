import { buildQueryParams, httpRequest } from "@/lib/server";
import { CreateRoleRequestDto, RolePermissionChange, UpdateRoleRequestDto } from "../types";
import { Role } from "../types/role.type";

/**
 * Gọi API danh sách role với phân trang (nếu có filter)
 */
export async function getRoles(params: Record<string, any> = {}): Promise<Role[]> {
  const query = buildQueryParams(params);
  return httpRequest('/roles', { method: 'GET', query });
}

/**
 * Tạo mới role
 */
export async function createRole(data: CreateRoleRequestDto): Promise<Role> {
  return httpRequest('/roles', {
    method: 'POST',
    body: data,
  });
}

/**
 * Cập nhật role
 */
export async function updateRole(id: number, data: UpdateRoleRequestDto): Promise<Role> {
  return httpRequest(`/roles/${id}`, { method: 'PUT', body: data });
}

/**
 * Xoá role
 */
export async function deleteRole(id: number): Promise<void> {
  return httpRequest(`/roles/${id}`, { method: 'DELETE' });
}

/**
 * Chỉnh sửa quyền cho role
 */
export async function updateRolePermissions(changes: RolePermissionChange[]): Promise<{ updated: number }> {
  return httpRequest('/roles/update-permissions', {
    method: 'POST',
    body: {
      changes,
    },
  });
}