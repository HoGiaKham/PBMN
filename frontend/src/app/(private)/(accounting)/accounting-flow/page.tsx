"use client";

import { createOrUpdateAccountingFlow } from "@/features/accounting";
import { useAccountingFlowsQuery } from "@/features/accounting/queries/accounting-flow.query";
import type { AccountingFlow } from "@/features/accounting/types/accounting-flow.types";
import {
	useIntegrationConfigsQuery,
	useFetchProviderConfigQuery,
} from "@/features/integration-config";
import type { IntegrationConfig } from "@/features/integration-config/types/integration-config.types";
import type { TemplateItem } from "./types";
import { IntegrationType, IntegrationProvider } from "@/lib/shared/enums";
import { useCallback, useMemo, useState } from "react";
import { LuLoader as LoaderIcon, LuPackage as PackageIcon, LuPlus as PlusIcon } from "react-icons/lu";
import AccountingFlowItem from "./components/AccountingFlowItem";

export default function AccountingFlowPage() {
	const { data: flows = [], isLoading: flowsLoading, refetch: refetchFlows } = useAccountingFlowsQuery();
	const { data: configs = [], isLoading: configsLoading } = useIntegrationConfigsQuery();

	const [editingFlowId, setEditingFlowId] = useState<string | null>(null);
	const [localFlows, setLocalFlows] = useState<AccountingFlow[]>([]); // Flows chưa lưu (tạm)
	const [savingId, setSavingId] = useState<string | null>(null);

	/* ================== DATA ================== */

	const shippingConfigs = useMemo(
		() => (configs || []).filter((c: IntegrationConfig) => c.type === IntegrationType.SHIPPING),
		[configs],
	);

	const accountingConfigs = useMemo(
		() => (configs || []).filter((c: IntegrationConfig) => c.type === IntegrationType.ACCOUNTING),
		[configs],
	);

	// Get flows that are actually saved + local flows (temporary)
	const allFlows = useMemo(() => {
		return [...flows, ...localFlows];
	}, [flows, localFlows]);

	// Get default flow (isDefault = true)
	const defaultFlow = useMemo(() => {
		return allFlows.find((f) => f.isDefault === true) || null;
	}, [allFlows]);

	// Get non-default flows (filter out default flow)
	const nonDefaultFlows = useMemo(() => {
		return allFlows.filter((f) => !f.isDefault);
	}, [allFlows]);

	// Get shipping configs that don't have flows yet
	const availableShippingConfigs = useMemo(() => {
		if (!configs || !shippingConfigs.length) return [];
		const usedSourceIds = new Set(nonDefaultFlows.map((f) => f.sourceConfigId).filter(Boolean));
		return shippingConfigs.filter((c) => !usedSourceIds.has(c.id));
	}, [configs, shippingConfigs, nonDefaultFlows]);

	/* ================== TEMPLATE FETCHING ================== */
	// Chỉ fetch templates khi đang edit một flow cụ thể
	const editingFlow = editingFlowId ? allFlows.find((f) => f.id === editingFlowId) : null;
	const templateQueryParams = useMemo(() => {
		if (!editingFlow || !editingFlow.targetConfigId) return null;
		const accountingConfig = accountingConfigs.find((c) => c.id === editingFlow.targetConfigId);
		if (!accountingConfig) return null;
		return {
			provider: accountingConfig.provider,
			configId: accountingConfig.id,
		};
	}, [editingFlow, accountingConfigs]);

	const { data: templateData, isLoading: templatesLoading } = useFetchProviderConfigQuery(templateQueryParams);
	const templates = useMemo(() => (templateData?.templates || []) as TemplateItem[], [templateData]);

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
		};
		setLocalFlows((prev) => [...prev, tempFlow]);
		setEditingFlowId(tempFlow.id);
	}, []);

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
		};
		setLocalFlows((prev) => [...prev, tempFlow]);
		setEditingFlowId(tempFlow.id);
	}, []);

	const handleEditFlow = useCallback((flowId: string) => {
		setEditingFlowId(flowId);
	}, []);

	const handleAccountingConfigChange = useCallback(
		(flowId: string, targetConfigId: string | null) => {
			// Update flow trong localFlows hoặc flows
			const isLocalFlow = localFlows.some((f) => f.id === flowId);

			if (isLocalFlow) {
				setLocalFlows((prev) =>
					prev.map((f) => {
						if (f.id !== flowId) return f;
						const accountingConfig = accountingConfigs.find((c) => c.id === targetConfigId);
						return {
							...f,
							targetConfigId: targetConfigId || "",
							targetProvider: (accountingConfig?.provider || f.targetProvider) as IntegrationProvider,
							targetConfig: accountingConfig || undefined,
						};
					}),
				);
			} else {
				// Update trong flows (saved flows) - tạo bản copy tạm để edit
				const flow = flows.find((f) => f.id === flowId);
				if (flow) {
					const accountingConfig = accountingConfigs.find((c) => c.id === targetConfigId);
					setLocalFlows((prev) => {
						const existing = prev.find((f) => f.id === flowId);
						if (existing) {
							return prev.map((f) =>
								f.id === flowId
									? {
										...f,
										targetConfigId: targetConfigId || "",
										targetProvider: (accountingConfig?.provider || f.targetProvider) as IntegrationProvider,
										targetConfig: accountingConfig || undefined,
									}
									: f,
							);
						}
						return [
							...prev,
							{
								...flow,
								targetConfigId: targetConfigId || "",
								targetProvider: (accountingConfig?.provider || flow.targetProvider) as IntegrationProvider,
								targetConfig: accountingConfig || undefined,
							},
						];
					});
				}
			}
		},
		[localFlows, flows, accountingConfigs],
	);

	const handleTemplateChange = useCallback((flowId: string, templateId: string | null) => {
		const template = templates.find((t) => t.id === templateId) || null;

		setLocalFlows((prev) =>
			prev.map((f) => {
				if (f.id !== flowId) return f;

				// Convert TemplateItem sang AccountingFlowTemplate format
				const flowTemplate = template ? {
					id: template.id || "",
					name: template.name,
					metadata: template.metadata ? {
						companyID: typeof template.metadata.companyID === "string"
							? parseInt(template.metadata.companyID)
							: template.metadata.companyID,
						invoiceTemplateNo: template.metadata.invoiceTemplateNo,
						invoiceType: typeof template.metadata.invoiceType === "string"
							? parseInt(template.metadata.invoiceType)
							: template.metadata.invoiceType,
						businessAreas: typeof template.metadata.businessAreas === "string"
							? parseInt(template.metadata.businessAreas)
							: template.metadata.businessAreas,
						invSeries: template.metadata.invSeries,
						sellerLegalNameCustom: template.metadata.sellerLegalNameCustom,
						sellerAddressCustom: template.metadata.sellerAddressCustom,
						isInheritFromOldTemplate: template.metadata.isInheritFromOldTemplate,
					} : undefined,
				} : undefined;

				return {
					...f,
					metadata: flowTemplate
						? {
							template: flowTemplate,
						}
						: undefined,
				};
			}),
		);
	}, [templates]);

	const handleSave = useCallback(
		async (flow: AccountingFlow) => {
			if (!flow.targetConfigId) return;

			const savingKey = flow.isDefault ? flow.id : flow.sourceConfigId || flow.id;
			setSavingId(savingKey);

			try {
				const selectedAccounting = accountingConfigs.find((c) => c.id === flow.targetConfigId);
				if (!selectedAccounting) return;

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
				});

				// Remove from localFlows
				setLocalFlows((prev) => prev.filter((f) => f.id !== flow.id));

				// Refetch lại toàn bộ danh sách flows
				await refetchFlows();

				setEditingFlowId(null);
			} catch (error) {
				console.error("Failed to save flow:", error);
			} finally {
				setSavingId(null);
			}
		},
		[accountingConfigs, refetchFlows],
	);

	const handleToggleFlow = useCallback(async (flow: AccountingFlow) => {
		if (!flow.targetConfigId) return;

		const savingKey = flow.isDefault ? flow.id : flow.sourceConfigId || flow.id;
		setSavingId(savingKey);

		try {
			const selectedAccounting = accountingConfigs.find((c) => c.id === flow.targetConfigId);
			if (!selectedAccounting) return;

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
			});

			// Refetch lại toàn bộ danh sách flows
			await refetchFlows();
		} catch (error) {
			console.error("Failed to toggle flow:", error);
		} finally {
			setSavingId(null);
		}
	}, [accountingConfigs, refetchFlows]);

	/* ================== UI ================== */

	if (flowsLoading || configsLoading) {
		return (
			<div className="flex items-center justify-center py-12">
				<LoaderIcon className="w-6 h-6 animate-spin text-primary" />
				<span className="ml-2 text-sm text-slate-600">Đang tải dữ liệu...</span>
			</div>
		);
	}

	const defaultFlowForDisplay = defaultFlow ? (localFlows.find((f) => f.id === defaultFlow.id) || defaultFlow) : null;
	const defaultFlowId = defaultFlowForDisplay?.id;
	const isDefaultEditing = editingFlowId === defaultFlowId;
	const defaultFlowTemplates = isDefaultEditing ? templates : [];
	const defaultFlowTemplatesLoading = isDefaultEditing ? templatesLoading : false;
	const defaultLocalFlow = defaultFlow ? localFlows.find((f) => f.id === defaultFlow.id) : null;
	const defaultOriginalFlow = defaultFlow ? flows.find((f) => f.id === defaultFlow.id) : null;
	const defaultHasChanges = !!defaultLocalFlow && defaultOriginalFlow ? (
		defaultLocalFlow.targetConfigId !== defaultOriginalFlow.targetConfigId ||
		JSON.stringify(defaultLocalFlow.metadata?.template) !== JSON.stringify(defaultOriginalFlow.metadata?.template)
	) : !!defaultLocalFlow;

	return (
		<div className="min-h-screen bg-slate-50 p-content">
			<div className="space-y-6">
				{/* Default Flow Card - Hiển thị đầu tiên */}
				<div>
					<h2 className="text-lg font-semibold text-slate-900 mb-3">Flow mặc định</h2>
					{defaultFlowForDisplay ? (
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
							<AccountingFlowItem
								key={defaultFlowForDisplay.id}
								flow={defaultLocalFlow || defaultFlowForDisplay}
								shippingConfig={null}
								accountingConfigs={accountingConfigs}
								templates={defaultFlowTemplates}
								isLoadingTemplates={defaultFlowTemplatesLoading}
								isSaving={savingId === defaultFlowId}
								isEditing={isDefaultEditing}
								hasChanges={defaultHasChanges}
								onEdit={() => handleEditFlow(defaultFlowId!)}
								onCancel={() => {
									setEditingFlowId(null);
									setLocalFlows((prev) => prev.filter((f) => f.id !== defaultFlowId));
								}}
								onAccountingConfigChange={handleAccountingConfigChange}
								onTemplateChange={handleTemplateChange}
								onSave={() => handleSave(defaultLocalFlow || defaultFlowForDisplay)}
								onToggleFlow={() => handleToggleFlow(defaultLocalFlow || defaultFlowForDisplay)}
							/>
						</div>
					) : (
						<div className="bg-white rounded-lg border border-line p-6">
							<button
								onClick={handleAddDefaultFlow}
								className="w-full flex items-center justify-center gap-2 p-4 border-2 border-dashed border-primary rounded-lg hover:bg-primary/5 transition-colors"
							>
								<PlusIcon className="w-5 h-5 text-primary" />
								<span className="text-sm font-medium text-primary">Thiết lập flow mặc định</span>
							</button>
							<p className="text-xs text-slate-500 mt-2 text-center">
								Flow mặc định sẽ được sử dụng cho các shipping config chưa được cấu hình
							</p>
						</div>
					)}
				</div>

				{/* Non-Default Flows */}
				<div>
					<h2 className="text-lg font-semibold text-slate-900 mb-3">Flow theo shipping config</h2>
					{/* Grid cho shipping configs chưa có flow */}
					{availableShippingConfigs.length > 0 && (
						<div className="mb-4">
							<div className="grid grid-cols-6 gap-2">
								{availableShippingConfigs.map((config) => (
									<button
										key={config.id}
										onClick={() => handleAddNewFlow(config)}
										className="bg-white rounded-md border border-line hover:border-primary hover:shadow-md transition-all p-3 text-left flex flex-col items-center gap-2"
									>
										<PlusIcon className="w-6 h-6 text-primary" />
										<div className="text-left">
											<p className="text-sm font-medium text-slate-900">{config.name}</p>
											<p className="text-xs text-slate-500 mt-1">{config.provider}</p>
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
								const shippingConfig = flow.sourceConfig || shippingConfigs.find((c) => c.id === flow.sourceConfigId);
								if (!shippingConfig) return null;

								const isEditing = editingFlowId === flow.id;
								const currentTemplates = isEditing ? templates : [];
								const currentTemplatesLoading = isEditing ? templatesLoading : false;

								// Check if flow has changes: có trong localFlows nghĩa là đã có thay đổi
								const localFlow = localFlows.find((f) => f.id === flow.id);
								const originalFlow = flows.find((f) => f.id === flow.id);
								const hasChanges = !!localFlow && originalFlow ? (
									localFlow.targetConfigId !== originalFlow.targetConfigId ||
									JSON.stringify(localFlow.metadata?.template) !== JSON.stringify(originalFlow.metadata?.template)
								) : !!localFlow; // Nếu không có originalFlow (flow mới) thì có localFlow = có changes

								const savingKey = flow.sourceConfigId || flow.id;

								return (
									<AccountingFlowItem
										key={flow.id}
										flow={localFlow || flow} // Sử dụng localFlow nếu có (đã có thay đổi)
										shippingConfig={shippingConfig}
										accountingConfigs={accountingConfigs}
										templates={currentTemplates}
										isLoadingTemplates={currentTemplatesLoading}
										isSaving={savingId === savingKey}
										isEditing={isEditing}
										hasChanges={hasChanges}
										onEdit={() => handleEditFlow(flow.id)}
										onCancel={() => {
											setEditingFlowId(null);
											setLocalFlows((prev) => prev.filter((f) => f.id !== flow.id));
										}}
										onAccountingConfigChange={handleAccountingConfigChange}
										onTemplateChange={handleTemplateChange}
										onSave={() => handleSave(localFlow || flow)}
										onToggleFlow={() => handleToggleFlow(localFlow || flow)}
									/>
								);
							})}
						</div>
					) : (
						availableShippingConfigs.length === 0 && (
							<div className="bg-white rounded-lg border border-line p-12 text-center">
								<PackageIcon className="w-12 h-12 text-slate-400 mx-auto mb-3" />
								<p className="text-slate-600 font-medium">
									Chưa có flow nào được thiết lập
								</p>
							</div>
						)
					)}
				</div>
			</div>
		</div>
	);
}
