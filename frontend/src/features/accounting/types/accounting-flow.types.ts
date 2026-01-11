import type { IntegrationProvider, IntegrationType } from "@/lib/shared/enums";
import type { IntegrationConfig } from "@/features/integration-config/types/integration-config.types";
import type { AccountingTemplate } from "@/features/integration-config/types/integration-config.types";

export interface AccountingFlowTemplateMetadata {
	companyID?: number;
	invSeries?: string;
	invoiceType?: number;
	businessAreas?: number;
	invoiceTemplateNo?: string;
	sellerAddressCustom?: string;
	sellerLegalNameCustom?: string;
	isInheritFromOldTemplate?: boolean;
}

export interface AccountingFlowTemplate {
	id: string;
	name: string;
	metadata?: AccountingFlowTemplateMetadata;
	TemplateName?: string;
	IPTemplateID?: string;
}

export interface AccountingFlow {
	id: string;
	createdAt: string;
	updatedAt: string;
	sourceType: IntegrationType | string;
	sourceProvider: IntegrationProvider | string;
	sourceConfigId: string;
	sourceConfig?: IntegrationConfig;
	targetType: IntegrationType | string;
	targetProvider: IntegrationProvider | string;
	targetConfigId: string;
	targetConfig?: IntegrationConfig;
	isActive: boolean;
	metadata?: {
		template?: AccountingFlowTemplate;
		templateId?: string;
		templateCode?: string;
		templateName?: string;
	};
}
