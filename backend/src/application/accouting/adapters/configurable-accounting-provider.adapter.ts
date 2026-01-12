import { AccountingProvider } from "src/shared/enums/integration.enums";
import { AccountingProviderPort } from "../ports/accounting-provider.port";
import { GetTemplateConfigPayload } from "../ports/payloads/get-template-config.payload";
import { ValidatePayload } from "../ports/payloads";
import { SendVatInvoicesPayload } from "../ports/payloads/send-vat-invoices.payload";
import { GetTemplateConfigResult } from "../ports/results/get-template-config.result";
import { ValidateResult } from "../ports/results";
import { SendVatInvoicesResult } from "../ports/results/send-vat-invoices.result";

/**
 * Adapter để wrap provider và inject config từ database
 * Không phải Injectable vì được tạo động bởi factory
 */
export class ConfigurableAccountingProviderAdapter implements AccountingProviderPort {
  readonly code: AccountingProvider;

  constructor(private readonly baseProvider: AccountingProviderPort) {
    this.code = baseProvider.code;
  }

  validate(payload: ValidatePayload): Promise<ValidateResult> {
    if (!this.baseProvider.validate) {
      throw new Error(`Provider ${this.code} does not support validate`);
    }
    return this.baseProvider.validate(payload);
  }

  sendVatInvoices(payload: SendVatInvoicesPayload): Promise<SendVatInvoicesResult> {
    if (!this.baseProvider.sendVatInvoices) {
      throw new Error(`Provider ${this.code} does not support send vat invoices`);
    }
    return this.baseProvider.sendVatInvoices(payload);
  }

  getTemplateConfig(payload: GetTemplateConfigPayload): Promise<GetTemplateConfigResult> {
    if (!this.baseProvider.getTemplateConfig) {
      throw new Error(`Provider ${this.code} does not support getTemplateConfig`);
    }
    return this.baseProvider.getTemplateConfig(payload);
  }

  // getReceipt(payload: ValidatePayload): Promise<ValidateResult> {
  //   throw new Error("Method not implemented.");
  // }
}
