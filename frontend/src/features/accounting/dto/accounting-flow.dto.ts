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