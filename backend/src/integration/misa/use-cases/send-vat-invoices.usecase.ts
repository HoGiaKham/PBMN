import { Injectable } from "@nestjs/common";
import { SendVatInvoicesPayload } from "src/application/accouting/ports/payloads";
import { SendVatInvoicesResult } from "src/application/accouting/ports/results";
import { MISA_API_ENDPOINTS } from "../constants/misa-api.constants";
import { SendVatInvoicesToMisaMapper } from "../mappers/send-vat-invoices.mapper";
import { MisaClient } from "../misa.client";

@Injectable()
export class SendVatInvoicesUseCase {
  constructor(private client: MisaClient) { }

  async execute(input: SendVatInvoicesPayload): Promise<SendVatInvoicesResult> {
    // Sử dụng mapper để convert payload sang format GHN API
    const payload = SendVatInvoicesToMisaMapper.map(input);

    const config = input.config;
 
    console.dir(payload, { depth: null }); 
    
    const response = await this.client.post({
      url: MISA_API_ENDPOINTS.SEND_VAT_INVOICES,
      body: payload,
      header: {
        taxcode: config.taxCode,
        Authorization: `Bearer ${config.accessToken}`,
      },
    });


    console.log(response)

    if (response) {
      return {
        success: true,
        orderIds: response.data.map((item: any) => item.RefID),
      };
    }

    return {
      success: false,
      orderIds: [],
    }
  }
}
