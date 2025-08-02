
import { buildQueryParams, httpRequest } from "@/lib";
import { PaginationResult } from "@/types/pagination-result";
import { FilterUserRequestDto, User } from "../types";
import { CreateUserRequestDto } from "../types/create-user-dto";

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
export async function getUserById(id: string): Promise<User> {
  return httpRequest(`/users/${id}`, { method: 'GET' })
}

/**
 * Tạo người dùng mới
 */
export async function createUser(data: CreateUserRequestDto): Promise<User> {
  return httpRequest('/users/create', { method: 'POST', body: data })
}