import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import {
  CreateTelesalesActionDto,
  GetTelesalesActionDto,
  TelesalesAction,
  UpdateTelesalesActionDto,
} from "../types"

export async function getTelesalesActions(
  params?: GetTelesalesActionDto,
): Promise<PaginatedResult<TelesalesAction>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-action", { method: "GET", query })
}

export async function getTelesalesActionById(id: string): Promise<TelesalesAction> {
  return httpRequest(`/telesales-action/${id}`, { method: "GET" })
}

export async function createTelesalesAction(
  payload: CreateTelesalesActionDto,
): Promise<TelesalesAction> {
  return httpRequest("/telesales-action", { method: "POST", body: payload })
}

export async function updateTelesalesAction(
  id: string,
  payload: UpdateTelesalesActionDto,
): Promise<TelesalesAction> {
  return httpRequest(`/telesales-action/${id}`, { method: "PUT", body: payload })
}

export async function deleteTelesalesAction(id: string): Promise<void> {
  await httpRequest(`/telesales-action/${id}`, { method: "DELETE" })
}


