import { Injectable } from "@nestjs/common";
import { ValidatePayload } from "src/application/accouting/ports/payloads";
import { ValidateResult } from "src/application/accouting/ports/results";
import { MISA_API_ENDPOINTS } from "../constants/misa-api.constants";
import { MisaClient } from "../misa.client";

@Injectable()
export class ValidateUseCase {
  constructor(private client: MisaClient) { }

  async execute(input: ValidatePayload): Promise<ValidateResult> {
    // Sử dụng mapper để convert payload sang format GHN API
    // console.log(input)

    const response = await this.client.postForm({
      url: MISA_API_ENDPOINTS.VALIDATE,
      body: {
        grant_type: 'password',
        username: input.username,
        password: input.password,
      },
      header: {
        taxcode: input.taxCode,
      },
    });

    if (response.access_token) {
      return {
        success: true,
        accessToken: response.access_token,
        refreshToken: response.refresh_token,
        userId: response.UserID,
        username: response.UserName,
        fullName: response.FullName,
        companyId: response.CompanyID,
        taxCode: response.TaxCode,
        isInvoiceWithCode: response.IsInvoiceWithCode,
        organizationUnitID: response.OrganizationUnitID,
        expiredAt: response.expires,
      };
    }

    return {
      success: false
    }
  }
}
