import { httpRequest, buildQueryParams } from "@/lib/server"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import type {
  IntegrationConfig,
  CreateIntegrationConfigDto,
  UpdateIntegrationConfigDto,
  GetIntegrationConfigsParams,
  ProviderConfigGateway,
  FetchProviderConfigParams,
} from "../types/integration-config.types"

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

/**
 * Bật/tắt toàn bộ integration configs của một provider
 */
export async function toggleProviderIntegrations(
  provider: IntegrationProvider,
  isActive: boolean,
): Promise<{ success: boolean }> {
  return httpRequest(`/integration-configs/provider/${provider}/status`, {
    method: "PUT",
    body: { isActive },
  })
}

export async function fetchProviderConfig(
  params: FetchProviderConfigParams,
): Promise<ProviderConfigGateway> {
  return httpRequest("/integration-configs/fetch-config", {
    method: "POST",
    body: params,
  })
}
