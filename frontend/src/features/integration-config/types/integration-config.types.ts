import { IntegrationProvider, IntegrationType } from "@/lib/shared/enums/integration.enums"

export interface IntegrationConfig {
  id: string
  type: IntegrationType
  provider: IntegrationProvider
  name: string
  config: Record<string, any>
  isActive: boolean
  priority: number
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
}

export interface UpdateIntegrationConfigDto {
  name?: string
  config?: Record<string, any>
  isActive?: boolean
  priority?: number
}

export interface GetIntegrationConfigsParams {
  provider?: IntegrationProvider
  type?: IntegrationType
}

export interface ProviderConfigGateway {
  shops?: Array<{
    id: string
    name: string
    phone?: string
    address?: string
    wardId?: string
    districtId?: string
    provinceId?: string
    status?: number
  }>
  serviceTypes?: Array<{
    id: number
    name: string
    description?: string
  }>
  message?: string
}

export interface FetchProviderConfigParams {
  provider: IntegrationProvider
  configId: string
  token: string
  clientSource?: string // Optional - chỉ cho GHTK
}

