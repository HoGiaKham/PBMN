import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type { CreateUserGroupDto, UpdateUserGroupDto, GetUserGroupDto, AddMemberDto } from "../dto"
import type { UserGroup, UserGroupMember } from "../types"

/**
 * Gọi API danh sách user groups với phân trang
 */
export async function getUserGroups(params: GetUserGroupDto): Promise<PaginatedResult<UserGroup>> {
  const query = buildQueryParams<GetUserGroupDto>(params)
  return httpRequest("/user-groups", { method: "GET", query: query })
}

/**
 * Lấy chi tiết user group theo ID
 */
export async function getUserGroupById(id: string): Promise<UserGroup> {
  return httpRequest(`/user-groups/${id}`, { method: "GET" })
}

/**
 * Tạo user group mới
 */
export async function createUserGroup(data: CreateUserGroupDto): Promise<UserGroup> {
  return httpRequest("/user-groups", { method: "POST", body: data })
}

/**
 * Cập nhật user group
 */
export async function updateUserGroup(id: string, data: UpdateUserGroupDto): Promise<UserGroup> {
  return httpRequest(`/user-groups/${id}`, { method: "PUT", body: data })
}

/**
 * Xóa user group theo ID
 */
export async function deleteUserGroup(id: string): Promise<HttpResult> {
  return httpRequest(`/user-groups/${id}`, { method: "DELETE" })
}

/**
 * Lấy danh sách members của group
 */
export async function getGroupMembers(groupId: string): Promise<UserGroupMember[]> {
  return httpRequest(`/user-groups/${groupId}/members`, { method: "GET" })
}

/**
 * Thêm member vào group
 */
export async function addMemberToGroup(
  groupId: string,
  data: AddMemberDto,
): Promise<UserGroupMember> {
  return httpRequest(`/user-groups/${groupId}/members`, { method: "POST", body: data })
}

/**
 * Xóa member khỏi group
 */
export async function removeMemberFromGroup(
  groupId: string,
  memberUserId: string,
): Promise<HttpResult> {
  return httpRequest(`/user-groups/${groupId}/members/${memberUserId}`, { method: "DELETE" })
}

/**
 * Cập nhật vai trò của member
 */
export async function updateMemberRole(
  groupId: string,
  memberUserId: string,
  role: string,
): Promise<UserGroupMember> {
  return httpRequest(`/user-groups/${groupId}/members/${memberUserId}/role`, {
    method: "PUT",
    body: { role },
  })
}
