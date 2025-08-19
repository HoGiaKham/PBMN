import { httpRequest } from '@/lib/server';
import { Permission } from '../types';

/**
 * Lấy toàn bộ permission
 */
export async function getAllPermissions(): Promise<Permission[]> {
  return httpRequest('/permissions', { method: 'GET' });
}

/**
 * Lấy permission theo Role ID
 */
export async function getPermissionsByRole(roleId: number): Promise<Permission[]> {
  return httpRequest(`/roles/${roleId}/permissions`, { method: 'GET' });
}
