import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { SyncLogStatus } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Phân tích lỗi thường gặp từ sync logs
 */
@Injectable()
export class AnalyzeSyncErrorsUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(channelId: string): Promise<
    {
      errorType: string;
      count: number;
      statusCodes: number[];
    }[]
  > {
    const logs = await this.syncLogRepo.findByChannelId(channelId, 100);
    const errorMap = new Map<
      string,
      { count: number; statusCodes: Set<number> }
    >();

    logs
      .filter((log) => log.status !== SyncLogStatus.SUCCESS)
      .forEach((log) => {
        const errorType = this.categorizeError(
          log.errorMessage,
          log.httpStatusCode,
        );
        const existing = errorMap.get(errorType) || {
          count: 0,
          statusCodes: new Set(),
        };
        existing.count++;
        if (log.httpStatusCode) {
          existing.statusCodes.add(log.httpStatusCode);
        }
        errorMap.set(errorType, existing);
      });

    return Array.from(errorMap.entries()).map(([errorType, data]) => ({
      errorType,
      count: data.count,
      statusCodes: Array.from(data.statusCodes),
    }));
  }

  /**
   * Helper method để phân loại lỗi
   */
  private categorizeError(errorMessage?: string, statusCode?: number): string {
    if (!errorMessage) return "Unknown Error";

    if (statusCode === 401 || statusCode === 403) return "Authentication Error";
    if (statusCode === 429) return "Rate Limit";
    if (statusCode && statusCode >= 500) return "Server Error";
    if (errorMessage.includes("timeout")) return "Timeout Error";
    if (errorMessage.includes("network")) return "Network Error";
    if (errorMessage.includes("No valid user participant"))
      return "Data Validation Error";

    return "Other Error";
  }
}

