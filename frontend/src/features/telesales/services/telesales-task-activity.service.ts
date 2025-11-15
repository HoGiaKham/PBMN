import { buildQueryParams, httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/shared/types"
import {
  TelesalesTaskActivity,
  CreateTelesalesTaskActivityDto,
  UpdateTelesalesTaskActivityDto,
} from "../types"

/**
 * Lấy tất cả activities
 */
export async function getTelesalesTaskActivities(): Promise<TelesalesTaskActivity[]> {
  return httpRequest("/telesales-task-activity", { method: "GET" })
}

/**
 * Lấy activity theo ID
 */
export async function getTelesalesTaskActivityById(
  id: string,
): Promise<TelesalesTaskActivity> {
  return httpRequest(`/telesales-task-activity/${id}`, { method: "GET" })
}

/**
 * Lấy activities theo fromStatusId
 */
export async function getTelesalesTaskActivitiesByFromStatusId(
  fromStatusId: string,
): Promise<TelesalesTaskActivity[]> {
  return httpRequest(`/telesales-task-activity/from-status/${fromStatusId}`, {
    method: "GET",
  })
}

/**
 * Tạo activity mới
 */
export async function createTelesalesTaskActivity(
  data: CreateTelesalesTaskActivityDto,
): Promise<TelesalesTaskActivity> {
  return httpRequest("/telesales-task-activity", { method: "POST", body: data })
}

/**
 * Cập nhật activity
 */
export async function updateTelesalesTaskActivity(
  id: string,
  data: UpdateTelesalesTaskActivityDto,
): Promise<TelesalesTaskActivity> {
  return httpRequest(`/telesales-task-activity/${id}`, {
    method: "PUT",
    body: data,
  })
}

/**
 * Xóa activity
 */
export async function deleteTelesalesTaskActivity(
  id: string,
): Promise<HttpResult> {
  return httpRequest(`/telesales-task-activity/${id}`, { method: "DELETE" })
}

