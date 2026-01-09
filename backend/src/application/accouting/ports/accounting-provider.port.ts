import { AccountingProvider } from "src/shared/enums/integration.enums";
import { SendVatInvoicesPayload } from "./payloads/send-vat-invoices.payload";
import { ValidatePayload } from "./payloads/validate.payload";
import { SendVatInvoicesResult } from "./results/send-vat-invoices.result";
import { ValidateResult } from "./results/validate.result";


export interface AccountingProviderPort {
  readonly code: AccountingProvider;

  // xác thực tài khoản kế toán
  validate(payload: ValidatePayload): Promise<ValidateResult>;

  // gửi hóa đơn thuế giá trị gia tăng
  sendVatInvoices(payload: SendVatInvoicesPayload): Promise<SendVatInvoicesResult>;

  // lấy hóa đơn thuế giá trị gia tăng từ bên tích hợp
  getReceipt?(payload: ValidatePayload): Promise<ValidateResult>;
}
