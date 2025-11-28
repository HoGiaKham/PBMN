import { httpRequest, buildQueryParams } from "@/lib/server"
import { IntegrationProvider, IntegrationType } from "@/lib/shared/enums/integration.enums"

export interface IntegrationConfig {
  id: string
  type: IntegrationType
  provider: IntegrationProvider
  name: string
  config: Record<string, any>
  isActive: boolean
  priority: number
  metadata?: Record<string, any>
  createdAt: string
  updatedAt: string
}

export interface CreateIntegrationConfigDto {
  provider: IntegrationProvider
  type?: IntegrationType
  name: string
  config: Record<string, any>
  isActive?: boolean
  priority?: number
  metadata?: Record<string, any>
}

export interface UpdateIntegrationConfigDto {
  name?: string
  config?: Record<string, any>
  isActive?: boolean
  priority?: number
  metadata?: Record<string, any>
}

export interface GetIntegrationConfigsParams {
  provider?: IntegrationProvider
  type?: IntegrationType
}

/**
 * Lấy danh sách integration configs
 */
export async function getIntegrationConfigs(
  params?: GetIntegrationConfigsParams,
): Promise<IntegrationConfig[]> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/integration-configs", { method: "GET", query })
}

/**
 * Tạo integration config mới
 */
export async function createIntegrationConfig(
  dto: CreateIntegrationConfigDto,
): Promise<IntegrationConfig> {
  return httpRequest("/integration-configs", {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật integration config
 */
export async function updateIntegrationConfig(
  id: string,
  dto: UpdateIntegrationConfigDto,
): Promise<IntegrationConfig> {
  return httpRequest(`/integration-configs/${id}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa integration config
 */
export async function deleteIntegrationConfig(id: string): Promise<{ success: boolean }> {
  return httpRequest(`/integration-configs/${id}`, {
    method: "DELETE",
  })
}

