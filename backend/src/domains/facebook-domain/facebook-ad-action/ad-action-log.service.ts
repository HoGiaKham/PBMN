// src/domains/marketing/facebook-ads-scale/ad-action-log.service.ts
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { AdActionLog } from "./entities/ad-action-log.entity";
import {
  AdActionType,
  AdEntityType,
  AdActionStatus,
} from "./types/enums/ad-action-log.enum";
import { GetAdActionLogsDto } from "./dto/get-ad-action-logs.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class AdActionLogService {
  constructor(
    @InjectRepository(AdActionLog)
    private readonly repo: Repository<AdActionLog>,
  ) {}

  // ad-action-log.service.ts
  async getLogs(
    filter: GetAdActionLogsDto,
  ): Promise<PaginatedResult<AdActionLog>> {
    const where: any = {};
    if (filter.status) where.status = filter.status;
    if (filter.sourceAdId) where.sourceAdId = filter.sourceAdId;
    if (filter.patternName) where.patternName = filter.patternName;

    const skip = (filter.page - 1) * filter.limit;

    const [items, total] = await this.repo.findAndCount({
      where,
      order: { createdAt: "DESC" },
      take: filter.limit,
      skip,
    });

    return {
      data: items,
      total,
      page: filter.page,
      limit: filter.limit,
    };
  }
  async createBatch(params: {
    adAccountId: string;
    entityType: AdEntityType;
    actionType: AdActionType;
    description?: string;
    sourceAdIds?: string[];
    payload: any;
  }) {
    const row = this.repo.create({
      ...params,
      status: AdActionStatus.PENDING,
    });
    return this.repo.save(row);
  }

  // Hoàn tất batch: SUCCESS/FAILED + response/error (chỉ 1 update)
  async finishBatch(
    id: string,
    status: AdActionStatus,
    response?: any,
    error?: any,
  ) {
    await this.repo.update(id, {
      status,
      ...(response !== undefined ? { response } : {}),
      ...(error !== undefined ? { error } : {}),
    });
  }
}
