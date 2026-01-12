import { httpRequest } from "@/lib/server";
import type { HttpResult } from "@/lib/shared/types";
import type { CreateManualVatInvoiceDto } from "../dto/accounting-vat-invoice.dto";
import type { GroupTaskResult } from "../types/create-vat-invoices.type";

/**
 * Lấy danh sách integration configs
 */
export async function createManualVatInvoices(
	body: CreateManualVatInvoiceDto
): Promise<HttpResult<GroupTaskResult>> {
	return httpRequest("/accounting/vat-invoices", { method: "POST", body })
}

