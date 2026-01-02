import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types" 
import type { CreateUserRequestDto } from "../dto/create-user.dto" 
import type { FilterUserRequestDto, GetAllUsersRequestDto } from "../dto/get-users.dto"
import type { User } from "../types/user.type"
import type { UpdateUserRequestDto } from "../dto/update-user.dto"

/**
 * Gọi API danh sách người dùng với phân trang
 */
export async function getAllUsers(params: GetAllUsersRequestDto): Promise<HttpResult<User[]>> {
  const query = buildQueryParams<GetAllUsersRequestDto>(params)
  return httpRequest("/users/all", { method: "GET", query: query })
}


/**
 * Gọi API danh sách người dùng với phân trang
 */
export async function getUsers(params: FilterUserRequestDto): Promise<PaginatedResult<User>> {
  const query = buildQueryParams<FilterUserRequestDto>(params)
  return httpRequest("/users", { method: "GET", query: query })
}

/**
 * Lấy chi tiết người dùng theo ID
 * @param id - Mã định danh người dùng
 */
export async function getUserById(id: string): Promise<User> {
  return httpRequest(`/users/${id}`, { method: "GET" })
}

/**
 * Tạo người dùng mới
 */
export async function createUser(data: CreateUserRequestDto): Promise<User> {
  return httpRequest("/users", { method: "POST", body: data })
}

/**
 * Cập nhật người dùng (chỉ sửa password, fullName, isActive)
 */
export async function updateUser(id: string, data: UpdateUserRequestDto): Promise<User> {
  return httpRequest(`/users/${id}`, { method: "PUT", body: data })
}

/**
 * Xoá người dùng theo ID
 * @param id - Mã định danh người dùng
 */
export async function deleteUser(id: string): Promise<HttpResult> {
  return httpRequest(`/users/${id}`, { method: "DELETE" })
}
