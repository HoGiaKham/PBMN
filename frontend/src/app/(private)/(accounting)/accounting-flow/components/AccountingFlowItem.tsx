"use client";

import { memo, useCallback, useMemo } from "react";
import { LuTruck as TruckIcon, LuCheck as CheckIcon, LuX as XIcon, LuLoader as LoaderIcon, LuPencil as EditIcon } from "react-icons/lu";
import Badge from "@/components/common/Badge";
import clsx from "clsx";
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown";
import TemplateSelection from "./TemplateSelection";
import Button from "@/components/common/button/Button";
import type { AccountingFlow } from "@/features/accounting/types/accounting-flow.types";
import type { IntegrationConfig } from "@/features/integration-config/types/integration-config.types";
import type { TemplateItem } from "../types";

interface AccountingFlowItemProps {
	flow: AccountingFlow;
	shippingConfig: IntegrationConfig | null;
	accountingConfigs: IntegrationConfig[];
	templates: TemplateItem[];
	isLoadingTemplates: boolean;
	isSaving: boolean;
	isEditing: boolean;
	hasChanges?: boolean;
	onEdit: () => void;
	onCancel: () => void;
	onAccountingConfigChange: (flowId: string, configId: string | null) => void;
	onTemplateChange: (flowId: string, templateId: string | null) => void;
	onSave: () => void;
	onToggleFlow: () => void;
}

function AccountingFlowItemInner({
	flow,
	shippingConfig,
	accountingConfigs,
	templates,
	isLoadingTemplates,
	isSaving,
	isEditing,
	hasChanges = false,
	onEdit,
	onCancel,
	onAccountingConfigChange,
	onTemplateChange,
	onSave,
	onToggleFlow,
}: AccountingFlowItemProps) {
	// All hooks MUST be called unconditionally at the top level
	const handleAccountingChange = useCallback(
		(config: IntegrationConfig | null) => {
			onAccountingConfigChange(flow.id, config?.id || null);
		},
		[flow.id, onAccountingConfigChange],
	);

	const handleTemplateChange = useCallback(
		(templateId: string | null) => {
			onTemplateChange(flow.id, templateId);
		},
		[flow.id, onTemplateChange],
	);

	const handleSave = useCallback(() => {
		onSave();
	}, [onSave]);

	const handleToggle = useCallback(() => {
		onToggleFlow();
	}, [onToggleFlow]);

	const getConfigLabel = useCallback((config: IntegrationConfig) => {
		return `${config.name} (${config.provider})`;
	}, []);

	const getConfigValue = useCallback((config: IntegrationConfig) => {
		return config.id;
	}, []);

	// Computed values using useMemo for performance
	const selectedAccountingConfig = useMemo(() => {
		if (!flow.targetConfigId) return null;
		return flow.targetConfig || accountingConfigs.find((c) => c.id === flow.targetConfigId) || null;
	}, [flow.targetConfigId, flow.targetConfig, accountingConfigs]);

	// Template từ flow.metadata.template (có sẵn trong view mode)
	const flowTemplate = useMemo(() => {
		return flow.metadata?.template || null;
	}, [flow.metadata]);

	// Template được chọn trong edit mode
	const selectedTemplateId = useMemo(() => {
		if (isEditing && templates.length > 0) {
			// Tìm template match với flow.metadata.template
			if (flowTemplate) {
				const matched = templates.find(
					(t) => t.id === flowTemplate.id,
				);
				return matched ? matched.id : null;
			}
		}
		return flowTemplate ? flowTemplate.id : null;
	}, [isEditing, templates, flowTemplate]);

	// hasChanges được pass từ parent

	return (
		<div
			className={clsx(
				"bg-white rounded-md border border-line hover:shadow-md transition-shadow flex flex-col",
				hasChanges && "border-primary/50 ring-1 ring-primary/20",
			)}
		>
			<div className="h-full flex-1">
				{/* Card Header */}
				<div className="p-3 border-b border-line bg-slate-50 rounded-t-md">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-4 flex-1">
							<div className="p-2.5 bg-blue-100 rounded-lg">
								<TruckIcon className="w-5 h-5 text-blue-800" />
							</div>
							<div className="flex-1">
								<h3 className="text-[0.8rem] font-semibold text-slate-900 mb-1">
									{flow.isDefault ? "Flow mặc định" : shippingConfig?.name || "N/A"}
								</h3>
								<div className="flex items-center gap-2">
									{flow.isDefault ? (
										<Badge
											colorClasses="bg-blue-100 text-blue-700 ring-1 ring-blue-200"
											className="text-xs"
										>
											Mặc định
										</Badge>
									) : shippingConfig ? (
										<Badge
											colorClasses="bg-slate-100 text-slate-700 ring-1 ring-slate-200"
											className="text-xs uppercase tracking-wide"
										>
											{shippingConfig.provider}
										</Badge>
									) : null}
									{flow.isActive && (
										<Badge
											colorClasses="bg-green-100 text-green-700 ring-1 ring-green-200"
											className="text-xs"
										>
											Đang hoạt động
										</Badge>
									)}
									{hasChanges && (
										<Badge
											colorClasses="bg-amber-100 text-amber-700 ring-1 ring-amber-200"
											className="text-xs"
										>
											Đã thay đổi
										</Badge>
									)}
								</div>
							</div>
						</div>
						<div className="flex items-center gap-2">
							{flow.targetConfigId && (
								<button
									onClick={handleToggle}
									disabled={isSaving || isEditing}
									className={clsx(
										"flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium transition-colors",
										flow.isActive
											? "bg-green-50 text-green-700 hover:bg-green-100 border border-green-200"
											: "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200",
										(isSaving || isEditing) && "opacity-50 cursor-not-allowed",
									)}
								>
									{flow.isActive ? (
										<>
											<CheckIcon className="w-4 h-4" />
											<span>Đang hoạt động</span>
										</>
									) : (
										<>
											<XIcon className="w-4 h-4" />
											<span>Đã tắt</span>
										</>
									)}
								</button>
							)}
							{isEditing ? (
								<>
									<Button
										variant="secondary"
										size="sm"
										disabled={isSaving}
										onClick={onCancel}
									>
										Hủy
									</Button>
									<Button
										variant="primary"
										size="sm"
										disabled={isSaving || !hasChanges}
										onClick={handleSave}
									>
										{isSaving ? (
											<>
												<LoaderIcon className="w-4 h-4 animate-spin" />
												<span>Đang lưu...</span>
											</>
										) : (
											<>
												<CheckIcon className="w-4 h-4" />
												<span>Lưu</span>
											</>
										)}
									</Button>
								</>
							) : (
								<Button
									variant="secondary"
									size="sm"
									disabled={isSaving}
									onClick={onEdit}
								>
									<EditIcon className="w-4 h-4" />
									<span>Sửa</span>
								</Button>
							)}
						</div>
					</div>
				</div>

				{/* Card Body */}
				<div className="p-3 space-y-2">
					{isEditing ? (
						<>
							{/* Edit Mode: Show dropdowns */}
							{/* Accounting Integration Selection */}
							<div>
								<DefaultSelectDropdown
									options={accountingConfigs}
									value={flow.targetConfigId}
									getLabel={getConfigLabel}
									getValue={getConfigValue}
									onChange={handleAccountingChange}
									label="Tích hợp kế toán"
									placeholder="Chọn tích hợp kế toán"
									className="w-full"
									buttonClassName="w-full"
									disabled={isSaving}
								/>
							</div>

							{/* Template Selection - chỉ hiện khi đã chọn accounting config */}
							{flow.targetConfigId && (
								<div>
									<TemplateSelection
										templates={templates}
										selectedTemplateId={selectedTemplateId}
										onChange={handleTemplateChange}
										isLoading={isLoadingTemplates}
										disabled={isSaving}
										hasAccountingConfigs={accountingConfigs.length > 0}
									/>
								</div>
							)}
						</>
					) : (
						<>
							{/* View Mode: Show info từ flow */}
							{selectedAccountingConfig && (
								<div className="space-y-2">
									<div className="p-2 bg-blue-50 border border-blue-200 rounded-md">
										<p className="text-xs font-medium text-blue-900 mb-1">Accounting Integration</p>
										<p className="text-sm text-blue-700">
											{selectedAccountingConfig.name} ({selectedAccountingConfig.provider})
										</p>
									</div>

									{/* Template Info từ flow.metadata.template */}
									{flowTemplate && (
										<div className="flex items-start gap-3 p-3 bg-green-50 border border-green-200 rounded-md">
											<div className="p-1 bg-green-100 rounded-full mt-0.5 flex-shrink-0">
												<CheckIcon className="w-4 h-4 text-green-600" />
											</div>
											<div className="flex-1">
												<p className="text-sm font-medium text-green-900 mb-0.5">Template</p>
												<p className="text-sm text-green-700">
													{flowTemplate.TemplateName || flowTemplate.name || "N/A"}
												</p>
												{flowTemplate.IPTemplateID && (
													<p className="text-xs text-green-600 mt-1">
														Code: {flowTemplate.IPTemplateID}
													</p>
												)}
												{flowTemplate.metadata && (
													<div className="mt-2 space-y-1 text-xs text-green-700">
														{flowTemplate.metadata.sellerLegalNameCustom && (
															<p>{flowTemplate.metadata.sellerLegalNameCustom}</p>
														)}
														{flowTemplate.metadata.sellerAddressCustom && (
															<p>{flowTemplate.metadata.sellerAddressCustom}</p>
														)}
														{flowTemplate.metadata.invSeries && (
															<p>Series: {flowTemplate.metadata.invSeries}</p>
														)}
													</div>
												)}
											</div>
										</div>
									)}

									{!flowTemplate && flow.targetConfigId && (
										<div className="p-2 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-700">
											Chưa chọn template
										</div>
									)}
								</div>
							)}

							{!flow.targetConfigId && (
								<div className="bg-red-100 p-2 rounded-md border-t border-red-200">
									<div className="text-[0.75rem] font-semibold text-red-800">
										Chưa chọn accounting integration
									</div>
								</div>
							)}
						</>
					)}
				</div>
			</div>
		</div>
	);
}

const AccountingFlowItem = memo(AccountingFlowItemInner);

export default AccountingFlowItem;
