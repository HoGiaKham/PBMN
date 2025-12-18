import { Injectable } from "@nestjs/common";
import { ReportProducer } from "src/interfaces/queue/producers/report.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";

@Injectable()
export class UpdateAdSpendReportUseCase {
  constructor(private readonly reportProducer: ReportProducer) {}

  async execute(userId: string): Promise<HttpResult> {
    try {
      await this.reportProducer.enqueueReportAutomation({
        trigger: "manually",
        userId,
      });
      return {
        success: true,
        message: "Report updated successfully",
      };
    } catch {
      return {
        success: false,
        message: "Failed to update report",
      };
    }
  }
}

