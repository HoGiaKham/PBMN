"use client"

import { useState, useEffect, useCallback } from "react"
import {
  getIntegrationConfigs,
  createIntegrationConfig,
  updateIntegrationConfig,
  deleteIntegrationConfig,
  type IntegrationConfig,
  type CreateIntegrationConfigDto,
} from "@/features/integration-config/services/integration-config.service"
import { IntegrationProvider, getIntegrationType } from "@/lib/shared/enums/integration.enums"
import GHNConfigForm from "./integrations/GHNConfigForm"
import GHTKConfigForm from "./integrations/GHTKConfigForm"
import ViettelPostConfigForm from "./integrations/ViettelPostConfigForm"
import MISAConfigForm from "./integrations/MISAConfigForm"
import ConfigList from "./integrations/ConfigList"

type IntegrationOption = {
  id: string
  name: string
  initials: string
  description: string
  tags: string[]
  provider: IntegrationProvider
}

interface IntegrationConfigPanelProps {
  integration: IntegrationOption
}

export default function IntegrationConfigPanel({ integration }: IntegrationConfigPanelProps) {
  const [configs, setConfigs] = useState<IntegrationConfig[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [editingConfig, setEditingConfig] = useState<IntegrationConfig | null>(null)
  const [formData, setFormData] = useState<Record<string, any>>({
    name: "",
    token: "",
    shopId: "",
    clientSource: "",
    webhookSecret: "",
    priority: 0,
    isActive: true,
  })

  // Load configs
  const loadConfigs = useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await getIntegrationConfigs({ provider: integration.provider })
      setConfigs(data)
    } catch (error: any) {
      console.error("Failed to load configs:", error)
    } finally {
      setIsLoading(false)
    }
  }, [integration.provider])

  useEffect(() => {
    loadConfigs()
  }, [loadConfigs])

  // Reset form
  const resetForm = useCallback(() => {
    setFormData({
      name: "",
      token: "",
      shopId: "",
      clientSource: "",
      webhookSecret: "",
      priority: 0,
      isActive: true,
    })
    setEditingConfig(null)
  }, [])

  // Handle form data change
  const handleFormChange = useCallback((data: Partial<typeof formData>) => {
    setFormData((prev) => ({ ...prev, ...data }))
  }, [])

  // Edit config
  const handleEdit = useCallback((config: IntegrationConfig) => {
    setEditingConfig(config)
    const baseData: Record<string, any> = {
      name: config.name,
      token: config.config.token || "",
      webhookSecret: config.config.webhookSecret || "",
      priority: config.priority,
      isActive: config.isActive,
    }

    // Provider-specific fields
    if (integration.provider === IntegrationProvider.GHN) {
      baseData.shopId = config.config.shopId || ""
    } else if (integration.provider === IntegrationProvider.GHTK) {
      baseData.clientSource = config.config.clientSource || ""
    }

    setFormData(baseData)
  }, [integration.provider])

  // Delete config
  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("Bạn có chắc chắn muốn xóa cấu hình này?")) {
        return
      }

      try {
        await deleteIntegrationConfig(id)
        await loadConfigs()
      } catch (error: any) {
        alert(error?.message || "Không thể xóa cấu hình")
      }
    },
    [loadConfigs],
  )

  // Toggle active status
  const handleToggleActive = useCallback(
    async (config: IntegrationConfig) => {
      try {
        await updateIntegrationConfig(config.id, {
          isActive: !config.isActive,
        })
        await loadConfigs()
      } catch (error: any) {
        alert(error?.message || "Không thể cập nhật trạng thái")
      }
    },
    [loadConfigs],
  )

  // Submit form
  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setIsSubmitting(true)

      try {
        // Build config object based on provider
        const configObj: Record<string, any> = {
          token: formData.token,
        }

        // Provider-specific fields
        if (integration.provider === IntegrationProvider.GHN) {
          if (formData.shopId) {
            configObj.shopId = formData.shopId
          }
        } else if (integration.provider === IntegrationProvider.GHTK) {
          if (formData.clientSource) {
            configObj.clientSource = formData.clientSource
          }
        }

        if (formData.webhookSecret) {
          configObj.webhookSecret = formData.webhookSecret
        }

        if (editingConfig) {
          // Update existing
          await updateIntegrationConfig(editingConfig.id, {
            name: formData.name,
            config: configObj,
            priority: formData.priority,
            isActive: formData.isActive,
          })
        } else {
          // Create new
          const dto: CreateIntegrationConfigDto = {
            provider: integration.provider,
            type: getIntegrationType(integration.provider),
            name: formData.name,
            config: configObj,
            priority: formData.priority,
            isActive: formData.isActive,
          }
          await createIntegrationConfig(dto)
        }

        resetForm()
        await loadConfigs()
      } catch (error: any) {
        alert(error?.message || "Không thể lưu cấu hình")
      } finally {
        setIsSubmitting(false)
      }
    },
    [formData, editingConfig, integration.provider, loadConfigs, resetForm],
  )

  // Render form based on provider
  const renderForm = () => {
    switch (integration.provider) {
      case IntegrationProvider.GHN:
        return (
          <GHNConfigForm
            formData={{
              name: formData.name || "",
              token: formData.token || "",
              shopId: formData.shopId || "",
              webhookSecret: formData.webhookSecret || "",
              priority: formData.priority || 0,
              isActive: formData.isActive ?? true,
            }}
            onChange={handleFormChange}
          />
        )
      case IntegrationProvider.GHTK:
        return (
          <GHTKConfigForm
            formData={{
              name: formData.name || "",
              token: formData.token || "",
              clientSource: formData.clientSource || "",
              webhookSecret: formData.webhookSecret || "",
              priority: formData.priority || 0,
              isActive: formData.isActive ?? true,
            }}
            onChange={handleFormChange}
          />
        )
      case IntegrationProvider.VIETTEL_POST:
        return (
          <ViettelPostConfigForm
            formData={{
              name: formData.name || "",
              token: formData.token || "",
              webhookSecret: formData.webhookSecret || "",
              priority: formData.priority || 0,
              isActive: formData.isActive ?? true,
            }}
            onChange={handleFormChange}
          />
        )
      case IntegrationProvider.MISA:
        return (
          <MISAConfigForm
            formData={{
              name: formData.name || "",
              token: formData.token || "",
              webhookSecret: formData.webhookSecret || "",
              priority: formData.priority || 0,
              isActive: formData.isActive ?? true,
            }}
            onChange={handleFormChange}
          />
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-base font-semibold text-gray-900">Thiết lập {integration.name}</p>
        <p className="text-sm text-gray-500">
          Điền token/credentials để kích hoạt kết nối. Bạn có thể thêm nhiều tài khoản.
        </p>
      </header>

      <form className="space-y-4" onSubmit={handleSubmit}>
        {renderForm()}

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 rounded-[6px] bg-primary py-2.5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
          >
            {isSubmitting ? "Đang lưu..." : editingConfig ? "Cập nhật" : "Lưu kết nối"}
          </button>
          {editingConfig && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-[6px] border border-line px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-primary/40"
            >
              Hủy
            </button>
          )}
        </div>
      </form>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          Kết nối hiện có ({configs.length})
        </p>
        <ConfigList
          configs={configs}
          isLoading={isLoading}
          onEdit={handleEdit}
          onDelete={handleDelete}
          onToggleActive={handleToggleActive}
        />
      </div>
    </div>
  )
}

