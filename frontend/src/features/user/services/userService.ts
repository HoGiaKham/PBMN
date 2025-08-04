
import { buildQueryParams, httpRequest } from "@/lib";
import { PaginationResult } from "@/types/pagination-result";
import { FilterUserRequestDto, UpdateUserRequestDto, User } from "../types";
import { CreateUserRequestDto } from "../types/create-user.dto";
import { HttpResult } from "@/types";

/**
 * Gọi API danh sách người dùng với phân trang
 */
export async function getUsers(params: FilterUserRequestDto = {}): Promise<PaginationResult<User>> {
  const query = buildQueryParams<FilterUserRequestDto>(params);
  return httpRequest('/users', { method: 'GET', query: query });
}

/**
 * Lấy chi tiết người dùng theo ID
 * @param id - Mã định danh người dùng
 */
export async function getUserById(id: number): Promise<User> {
  return httpRequest(`/users/${id}`, { method: 'GET' })
}

/**
 * Tạo người dùng mới
 */
export async function createUser(data: CreateUserRequestDto): Promise<User> {
  return httpRequest('/users', { method: 'POST', body: data });
}

/**
 * Cập nhật người dùng (chỉ sửa password, fullName, isActive)
 */
export async function updateUser(id: number, data: UpdateUserRequestDto): Promise<User> {
  return httpRequest(`/users/${id}`, { method: 'PUT', body: data });
}

/**
 * Xoá người dùng theo ID
 * @param id - Mã định danh người dùng
 */
export async function deleteUser(id: number): Promise<HttpResult> {
  return httpRequest(`/users/${id}`, { method: 'DELETE' });
}
