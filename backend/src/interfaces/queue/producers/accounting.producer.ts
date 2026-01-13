import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import { AccountingVatInvoiceLogJob } from "../interfaces/accounting-jobs";

@Injectable()
export class AccountingProducer {

  constructor(@InjectQueue(QUEUES.ACCOUNTING) private readonly queue: Queue) { }

  /**
   * Enqueue job để tạo telesale task từ số điện thoại mới
   */
  async enqueueVatInvoiceLog(payload: AccountingVatInvoiceLogJob) {
    const jobId = `accounting_vat_invoice_log:${payload.userId || 'unknown'}:${Date.now()}`;

    return this.queue.add(JOBS.TELESALE_TASK, payload, {
      jobId,
      attempts: 3, // Retry 3 lần nếu fail
      delay: 3000, // 3 giây
      backoff: {
        type: "exponential",
        delay: 5000, // Bắt đầu với 5 giây
      },
    });
  }

}
