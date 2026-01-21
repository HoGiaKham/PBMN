"use client"

import { createOrUpdateAccountingFlow } from "@/features/accounting"
import { useAccountingFlowsQuery } from "@/features/accounting/queries/accounting-flow.query"
import type { AccountingFlow } from "@/features/accounting/types/accounting-flow.types"
import {
  useFetchProviderConfigQuery,
  useIntegrationConfigsQuery,
} from "@/features/integration-config"
import type { IntegrationConfig } from "@/features/integration-config/types/integration-config.types"
import { IntegrationProvider, IntegrationType } from "@/lib/shared/enums"
import { useCallback, useEffect, useMemo, useState } from "react"
import {
  LuLoader as LoaderIcon,
  LuPackage as PackageIcon,
  LuPlus as PlusIcon,
} from "react-icons/lu"
import AccountingFlowItem from "./components/AccountingFlowItem"
import type { TemplateItem } from "./types"

export default function AccountingFlowPage() {
  const {
    data: flows = [],
    isLoading: flowsLoading,
    refetch: refetchFlows,
  } = useAccountingFlowsQuery()
  const { data: configs = [], isLoading: configsLoading } = useIntegrationConfigsQuery()

  const [editingFlow, setEditingFlow] = useState<AccountingFlow | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [allFlows, setAllFlows] = useState<AccountingFlow[]>(flows)

  useEffect(() => {
    setAllFlows(flows)
  }, [flows])
  /* ================== DATA ================== */

  const shippingConfigs = useMemo(
    () => (configs || []).filter((c: IntegrationConfig) => c.type === IntegrationType.SHIPPING),
    [configs],
  )

  const accountingConfigs = useMemo(
    () => (configs || []).filter((c: IntegrationConfig) => c.type === IntegrationType.ACCOUNTING),
    [configs],
  )

  // Get default flow (isDefault = true)
  const defaultFlow = useMemo(() => {
    return allFlows.find((f) => f.isDefault === true) || null
  }, [allFlows])

  // Get non-default flows (filter out default flow)
  const nonDefaultFlows = useMemo(() => {
    return allFlows.filter((f) => !f.isDefault)
  }, [allFlows])

  // Get shipping configs that don't have flows yet
  const availableShippingConfigs = useMemo(() => {
    if (!configs || !shippingConfigs.length) return []
    const usedSourceIds = new Set(nonDefaultFlows.map((f) => f.sourceConfigId).filter(Boolean))
    return shippingConfigs.filter((c) => !usedSourceIds.has(c.id))
  }, [configs, shippingConfigs, nonDefaultFlows])

  const [templateQueryParams, setTemplateQueryParams] = useState<{
    provider: IntegrationProvider
    configId: string
  } | null>(null)
  /* ================== TEMPLATE FETCHING ================== */

  // const templateQueryParams = useMemo(() => {
  // 	if (!editingFlow || !editingFlow.targetConfigId) return null;
  // 	const accountingConfig = accountingConfigs.find((c) => c.id === editingFlow.targetConfigId);
  // 	if (!accountingConfig) return null;
  // 	return {
  // 		provider: accountingConfig.provider,
  // 		configId: accountingConfig.id,
  // 	};
  // }, [editingFlow, accountingConfigs]);

  const {
    data: templateData,
    isLoading: templatesLoading,
    refetch: refetchTemplates,
  } = useFetchProviderConfigQuery(templateQueryParams)
  const templates = useMemo(() => (templateData?.templates || []) as TemplateItem[], [templateData])

  /* ================== ACTIONS ================== */

  const handleAddNewFlow = useCallback((shippingConfig: IntegrationConfig) => {
    // Tạo flow tạm (chưa lưu) với id tạm
    const tempFlow: AccountingFlow = {
      id: `temp-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sourceType: IntegrationType.SHIPPING,
      sourceProvider: shippingConfig.provider,
      sourceConfigId: shippingConfig.id,
      sourceConfig: shippingConfig,
      targetType: IntegrationType.ACCOUNTING,
      targetConfigId: "",
      targetProvider: IntegrationProvider.MISA,
      isActive: true,
      isDefault: false,
      metadata: undefined,
    }
    setAllFlows((prev) => [...prev, tempFlow])
    setEditingFlow(tempFlow)
  }, [])

  const handleAddDefaultFlow = useCallback(() => {
    // Tạo default flow tạm (chưa lưu)
    const tempFlow: AccountingFlow = {
      id: `temp-default-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sourceType: null,
      sourceProvider: null,
      sourceConfigId: null,
      sourceConfig: null,
      targetType: IntegrationType.ACCOUNTING,
      targetConfigId: "",
      targetProvider: IntegrationProvider.MISA,
      isActive: true,
      isDefault: true,
      metadata: undefined,
    }
    setAllFlows((prev) => [...prev, tempFlow])
    setEditingFlow(tempFlow)
  }, [])

  const handleAccountingConfigChange = useCallback(
    (flow: AccountingFlow, targetConfigId: string | null) => {
      const accountingConfig = accountingConfigs.find((c) => c.id === targetConfigId)
      if (!accountingConfig) return

      setTemplateQueryParams({
        provider: accountingConfig.provider,
        configId: accountingConfig.id,
      })

      setAllFlows((prev) =>
        prev.map((f) => {
          if (f.id !== flow.id) return f
          const accountingConfig = accountingConfigs.find((c) => c.id === targetConfigId)
          return {
            ...f,
            targetConfigId: targetConfigId || "",
            targetProvider: (accountingConfig?.provider || f.targetProvider) as IntegrationProvider,
            targetConfig: accountingConfig || undefined,
            metadata: undefined,
          }
        }),
      )
    },
    [allFlows, accountingConfigs],
  )

  const handleTemplateChange = useCallback(
    (flow: AccountingFlow, templateId: string | null) => {
      const template = templates.find((t) => t.id === templateId) || null

      setAllFlows((prev) =>
        prev.map((f) => {
          if (f.id !== flow.id) return f

          // Convert TemplateItem sang AccountingFlowTemplate format
          const flowTemplate = template
            ? {
                id: template.id || "",
                name: template.name,
                metadata: template.metadata
                  ? {
                      companyID:
                        typeof template.metadata.companyID === "string"
                          ? parseInt(template.metadata.companyID)
                          : template.metadata.companyID,
                      invoiceTemplateNo: template.metadata.invoiceTemplateNo,
                      invoiceType:
                        typeof template.metadata.invoiceType === "string"
                          ? parseInt(template.metadata.invoiceType)
                          : template.metadata.invoiceType,
                      businessAreas:
                        typeof template.metadata.businessAreas === "string"
                          ? parseInt(template.metadata.businessAreas)
                          : template.metadata.businessAreas,
                      invSeries: template.metadata.invSeries,
                      sellerLegalNameCustom: template.metadata.sellerLegalNameCustom,
                      sellerAddressCustom: template.metadata.sellerAddressCustom,
                      isInheritFromOldTemplate: template.metadata.isInheritFromOldTemplate,
                    }
                  : undefined,
              }
            : undefined

          return {
            ...f,
            metadata: flowTemplate
              ? {
                  template: flowTemplate,
                }
              : undefined,
          }
        }),
      )
    },
    [templates],
  )

  const handleSave = useCallback(
    async (flow: AccountingFlow) => {
      if (!flow.targetConfigId) return

      const savingKey = flow.isDefault ? flow.id : flow.sourceConfigId || flow.id
      setSavingId(savingKey)

      try {
        const selectedAccounting = accountingConfigs.find((c) => c.id === flow.targetConfigId)
        if (!selectedAccounting) return

        // Call create-or-update API
        const res = await createOrUpdateAccountingFlow({
          sourceConfigId: flow.sourceConfigId || null,
          sourceType: flow.sourceType || null,
          sourceProvider: flow.sourceProvider || null,
          targetConfigId: flow.targetConfigId,
          targetType: IntegrationType.ACCOUNTING,
          targetProvider: selectedAccounting.provider,
          metadata: flow.metadata,
          isActive: flow.isActive,
          isDefault: flow.isDefault || false,
        })

        // Refetch lại toàn bộ danh sách flows
        await refetchFlows()

        setEditingFlow(null)
      } catch (error) {
        console.error("Failed to save flow:", error)
      } finally {
        setSavingId(null)
      }
    },
    [accountingConfigs, refetchFlows],
  )

  const handleToggleFlow = useCallback(
    async (flow: AccountingFlow) => {
      if (!flow.targetConfigId) return

      const savingKey = flow.isDefault ? flow.id : flow.sourceConfigId || flow.id
      setSavingId(savingKey)

      try {
        const selectedAccounting = accountingConfigs.find((c) => c.id === flow.targetConfigId)
        if (!selectedAccounting) return

        const res = await createOrUpdateAccountingFlow({
          sourceConfigId: flow.sourceConfigId || null,
          sourceType: flow.sourceType || null,
          sourceProvider: flow.sourceProvider || null,
          targetConfigId: flow.targetConfigId,
          targetType: IntegrationType.ACCOUNTING,
          targetProvider: selectedAccounting.provider,
          metadata: flow.metadata,
          isActive: !flow.isActive,
          isDefault: flow.isDefault || false,
        })

        // Refetch lại toàn bộ danh sách flows
        await refetchFlows()
      } catch (error) {
        console.error("Failed to toggle flow:", error)
      } finally {
        setSavingId(null)
      }
    },
    [accountingConfigs, refetchFlows],
  )

  /* ================== UI ================== */

  if (flowsLoading || configsLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <LoaderIcon className="w-6 h-6 animate-spin text-primary" />
        <span className="ml-2 text-sm text-slate-600">Đang tải dữ liệu...</span>
      </div>
    )
  }

  const defaultFlowId = defaultFlow?.id
  const isDefaultEditing = editingFlow?.id === defaultFlowId
  const defaultFlowTemplates = isDefaultEditing ? templates : []
  const defaultFlowTemplatesLoading = isDefaultEditing ? templatesLoading : false

  return (
    <div className="min-h-screen bg-slate-50 p-content pb-[200px]">
      <div className="space-y-6">
        {/* Default Flow Card - Hiển thị đầu tiên */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Luồng tạo hóa đơn mặc định</h2>
          {defaultFlowId ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <AccountingFlowItem
                key={defaultFlow?.id}
                flow={defaultFlow}
                shippingConfig={null}
                accountingConfigs={accountingConfigs}
                templates={defaultFlowTemplates}
                isLoadingTemplates={defaultFlowTemplatesLoading}
                isSaving={savingId === defaultFlowId}
                isEditing={isDefaultEditing}
                onEdit={() => setEditingFlow(defaultFlow)}
                onCancel={() => {
                  setEditingFlow(null)
                }}
                onAccountingConfigChange={handleAccountingConfigChange}
                onTemplateChange={handleTemplateChange}
                onSave={() => handleSave(defaultFlow)}
                onToggleFlow={() => handleToggleFlow(defaultFlow)}
              />
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-line p-6">
              <button
                onClick={handleAddDefaultFlow}
                className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-primary rounded-lg hover:bg-primary/5 transition-colors"
              >
                <PlusIcon className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-primary">Thiết lập luồng mặc định</span>
              </button>
              <p className="text-xs text-slate-500 mt-2 text-center">
                Luồng mặc định sẽ được sử dụng cho các shipping config chưa được cấu hình
              </p>
            </div>
          )}
        </div>

        {/* Non-Default Flows */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-3">
            Luồng tạo hóa đơn theo đơn vị vận chuyển
          </h2>
          {/* Grid cho shipping configs chưa có flow */}
          {availableShippingConfigs.length > 0 && (
            <div className="mb-4">
              <div className="grid grid-cols-6 gap-2">
                {availableShippingConfigs.map((config) => (
                  <button
                    key={config.id}
                    onClick={() => handleAddNewFlow(config)}
                    className="p-3 bg-white rounded-df border border-line flex items-center gap-3 hover:border-primary hover:shadow-md transition-all"
                  >
                    <div className="p-2 rounded-full bg-blue-50 border border-blue-300">
                      <PlusIcon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-blue-800">{config.name}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Existing Non-Default Flows */}
          {nonDefaultFlows.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {nonDefaultFlows.map((flow) => {
                // Sử dụng sourceConfig từ flow (backend đã trả về), fallback về tìm trong configs
                const shippingConfig =
                  flow.sourceConfig || shippingConfigs.find((c) => c.id === flow.sourceConfigId)
                if (!shippingConfig) return null

                const isEditing = editingFlow?.id === flow.id
                const currentTemplates = isEditing ? templates : []
                const currentTemplatesLoading = isEditing ? templatesLoading : false

                const savingKey = flow.sourceConfigId || flow.id

                return (
                  <AccountingFlowItem
                    key={flow.id}
                    flow={flow}
                    shippingConfig={shippingConfig}
                    accountingConfigs={accountingConfigs}
                    templates={currentTemplates}
                    isLoadingTemplates={currentTemplatesLoading}
                    isSaving={savingId === savingKey}
                    isEditing={isEditing}
                    onEdit={() => setEditingFlow(flow)}
                    onCancel={() => {
                      setEditingFlow(null)
                    }}
                    onAccountingConfigChange={handleAccountingConfigChange}
                    onTemplateChange={handleTemplateChange}
                    onSave={() => handleSave(flow)}
                    onToggleFlow={() => handleToggleFlow(flow)}
                  />
                )
              })}
            </div>
          ) : (
            availableShippingConfigs.length === 0 && (
              <div className="bg-white rounded-lg border border-line p-12 text-center">
                <PackageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-slate-600 font-medium">Chưa có flow nào được thiết lập</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
}
