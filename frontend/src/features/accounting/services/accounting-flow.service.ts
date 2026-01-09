import { httpRequest } from "@/lib/server";
import type { HttpResult } from "@/lib/shared/types";
import type { CreateAccountingFlowPayload } from "../dto/accounting-flow.dto";

export async function getAccountingFlows(): Promise<HttpResult> {
	return httpRequest("/accounting/flows", { method: "GET" });
}

export async function createAccountingFlow(
	body: CreateAccountingFlowPayload,
): Promise<HttpResult> {
	return httpRequest("/accounting/flows", {
		method: "POST",
		body,
	});
}

export async function updateAccountingFlow(
	id: string,
	body: Partial<{
		isActive: boolean;
		metadata: any;
		targetConfigId: string;
		targetProvider: string;
	}>,
): Promise<HttpResult> {
	return httpRequest(`/accounting/flows/${id}`, {
		method: "PUT",
		body,
	});
}
