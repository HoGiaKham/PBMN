/* ================== TYPES ================== */

export interface CreateAccountingFlowPayload {
	sourceType: string;
	sourceProvider: string;
	sourceConfigId: string;

	targetType: string;
	targetProvider: string;
	targetConfigId: string;

	metadata?: any;
}

export interface CreateOrUpdateAccountingFlowPayload {
	sourceConfigId: string;
	sourceType?: string;
	sourceProvider?: string;
	targetConfigId?: string | null;
	targetType?: string;
	targetProvider?: string | null;
	metadata?: any;
	isActive?: boolean;
}