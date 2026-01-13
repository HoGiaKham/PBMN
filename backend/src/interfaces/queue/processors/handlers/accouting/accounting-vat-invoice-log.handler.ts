import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { AccountingVatInvoiceLogJob } from "src/interfaces/queue/interfaces/accounting-jobs";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class AccountingVatInvoiceLogHandler
  implements IJobHandler<AccountingVatInvoiceLogJob> {
  private readonly logger = new Logger(AccountingVatInvoiceLogHandler.name);
  readonly key = JOBS.ACCOUNTING_VAT_INVOICE_LOG;

  constructor(
  ) { }

  /**
   * Handler xử lý update task telesale khi có order được tạo/cập nhật
   * Kiểm tra scheduled actions với type "order_status" và thực thi nếu order status phù hợp
   * @param job - Job chứa orderId
   */
  async handle(job: Job<AccountingVatInvoiceLogJob>) {
    const { successOrders, failedOrders, userId } = job.data;

    try {

      console.log({ successOrders, failedOrders, userId });

      return {
        ok: true,
        result: {
          success: true,
          successOrders,
          failedOrders,
          userId,
        },
      };
    } catch (error: any) {
      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
          userId,
        },
      };
    }
  }
}
