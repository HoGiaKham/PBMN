import { Injectable } from "@nestjs/common";
import { AccountingProviderPort } from "src/application/accouting/ports/accounting-provider.port";
import { SendVatInvoicesPayload, ValidatePayload } from "src/application/accouting/ports/payloads";
import { SendVatInvoicesResult, ValidateResult } from "src/application/accouting/ports/results";
import { AccountingProvider } from "src/shared/enums/integration.enums";
import { ValidateUseCase } from "./use-cases/validate.usecase";
import { SendVatInvoicesUseCase } from "./use-cases/send-vat-invoices.usecase";

@Injectable()
export class MisaAccountingProvider implements AccountingProviderPort {
  readonly code = AccountingProvider.MISA;

  constructor(
    private readonly validateUseCase: ValidateUseCase,
    private readonly sendVatInvoicesUseCase: SendVatInvoicesUseCase,
  ) { }


  validate(payload: ValidatePayload): Promise<ValidateResult> {
    return this.validateUseCase.execute(payload);
  }

  sendVatInvoices(payload: SendVatInvoicesPayload): Promise<SendVatInvoicesResult> {
    return this.sendVatInvoicesUseCase.execute(payload);
  }

  // getReceipt?(payload: ValidatePayload): Promise<ValidateResult> {
  //   throw new Error("Method not implemented.");
  // }
}
