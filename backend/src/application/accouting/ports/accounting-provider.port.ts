import { AccountingProvider } from "src/shared/enums/integration.enums";
import { GetReceiptPayload } from "./payloads/get-receipt.payload";
import { GetTemplateConfigPayload } from "./payloads/get-template-config.payload";
import { SendVatInvoicesPayload } from "./payloads/send-vat-invoices.payload";
import { ValidatePayload } from "./payloads/validate.payload";
import { GetReceiptResult } from "./results/get-receipt.result";
import { GetTemplateConfigResult } from "./results/get-template-config.result";
import { SendVatInvoicesResult } from "./results/send-vat-invoices.result";
import { ValidateResult } from "./results/validate.result";


export interface AccountingProviderPort {
  readonly code: AccountingProvider;

  // xác thực tài khoản kế toán
  validate(payload: ValidatePayload): Promise<ValidateResult>;

  // gửi hóa đơn thuế giá trị gia tăng
  sendVatInvoices(payload: SendVatInvoicesPayload): Promise<SendVatInvoicesResult>;

  // lấy template config (mẫu hóa đơn, biểu mẫu, etc.)
  getTemplateConfig?(payload: GetTemplateConfigPayload): Promise<GetTemplateConfigResult>;

  // lấy hóa đơn thuế giá trị gia tăng từ bên tích hợp
  getReceipt?(payload: GetReceiptPayload): Promise<GetReceiptResult>;
}
