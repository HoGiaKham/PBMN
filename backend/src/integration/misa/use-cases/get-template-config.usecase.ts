import { Injectable } from "@nestjs/common";
import { GetTemplateConfigPayload } from "src/application/accouting/ports/payloads/get-template-config.payload";
import { GetTemplateConfigResult } from "src/application/accouting/ports/results/get-template-config.result";
import { MISA_API_ENDPOINTS } from "../constants/misa-api.constants";
import { MisaClient } from "../misa.client";

@Injectable()
export class GetTemplateConfigUseCase {
	constructor(private client: MisaClient) { }

	async execute(input: GetTemplateConfigPayload): Promise<GetTemplateConfigResult> {
		const config = input.config;

		// TODO: Implement actual MISA API call to fetch templates
		// For now, this is a simple placeholder structure
		const response = await this.client.post({
			url: MISA_API_ENDPOINTS.GET_TEMPLATES, // Placeholder endpoint
			body: {
				"TypeInvoice": "0",
				"TaxCode": config.taxCode,
				"UserName": config.userName,
				"Password": config.password,
			},
			header: {
				taxcode: config.taxCode,
				Authorization: `Bearer ${config.accessToken}`,
			},
		});

		const templates = JSON.parse(response.data);

		// TODO: Map response to AccountingTemplate[] format
		// This will be adjusted later based on actual MISA API response structure
		if (templates) {
			return {
				templates: templates.map((template: any) => ({
					id: template.IPTemplateID,
					name: template.TemplateName,
					metadata: {
						companyID: template.CompanyID,
						invoiceTemplateNo: template.InvTemplateNo,
						invoiceType: template.InvoiceType,
						specificInvoiceType: template.specificInvoiceType,
						isInheritFromOldTemplate: template.IsInheritFromOldTemplate,
						sellerLegalNameCustom: template.SellerLegalNameCustom,
						sellerAddressCustom: template.SellerAddressCustom,
						invSeries: template.InvSeries,
						businessAreas: template.BusinessAreas,
					}
				})),
			};
		}

		return {
			templates: [],
			message: "Failed to fetch templates",
		};
	}
}
