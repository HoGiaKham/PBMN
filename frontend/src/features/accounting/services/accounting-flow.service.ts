import { httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import type { CreateOrUpdateAccountingFlowPayload } from "../dto/accounting-flow.dto"
import type { AccountingFlow } from "../types/accounting-flow.types"

export async function getAccountingFlows(): Promise<AccountingFlow[]> {
  return httpRequest("/accounting/flows", { method: "GET" })
}

export async function createOrUpdateAccountingFlow(
  body: CreateOrUpdateAccountingFlowPayload,
): Promise<HttpResult> {
  return httpRequest("/accounting/flows", {
    method: "PUT",
    body,
  })
}

export async function deleteAccountingFlow(id: string): Promise<HttpResult> {
  return httpRequest(`/accounting/flows/${id}`, {
    method: "DELETE",
  })
}
