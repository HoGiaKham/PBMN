import { Injectable } from "@nestjs/common";
import { AccountingProviderPort } from "src/application/accouting/ports/accounting-provider.port";
import { GetTemplateConfigPayload } from "src/application/accouting/ports/payloads/get-template-config.payload";
import { SendVatInvoicesPayload, ValidatePayload } from "src/application/accouting/ports/payloads";
import { GetTemplateConfigResult } from "src/application/accouting/ports/results/get-template-config.result";
import { SendVatInvoicesResult, ValidateResult } from "src/application/accouting/ports/results";
import { AccountingProvider } from "src/shared/enums/integration.enums";
import { GetTemplateConfigUseCase } from "./use-cases/get-template-config.usecase";
import { ValidateUseCase } from "./use-cases/validate.usecase";
import { SendVatInvoicesUseCase } from "./use-cases/send-vat-invoices.usecase";

@Injectable()
export class MisaAccountingProvider implements AccountingProviderPort {
  readonly code = AccountingProvider.MISA;

  constructor(
    private readonly validateUseCase: ValidateUseCase,
    private readonly sendVatInvoicesUseCase: SendVatInvoicesUseCase,
    private readonly getTemplateConfigUseCase: GetTemplateConfigUseCase,
  ) { }

  validate(payload: ValidatePayload): Promise<ValidateResult> {
    return this.validateUseCase.execute(payload);
  }

  sendVatInvoices(payload: SendVatInvoicesPayload): Promise<SendVatInvoicesResult> {
    return this.sendVatInvoicesUseCase.execute(payload);
  }

  getTemplateConfig(payload: GetTemplateConfigPayload): Promise<GetTemplateConfigResult> {
    return this.getTemplateConfigUseCase.execute(payload);
  }

  // getReceipt?(payload: ValidatePayload): Promise<ValidateResult> {
  //   throw new Error("Method not implemented.");
  // }
}
