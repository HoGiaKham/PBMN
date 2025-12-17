import { Inject, Injectable } from "@nestjs/common";
import {
  IBlacklistPhoneRepository,
  BLACKLIST_PHONE_REPOSITORY_TOKEN,
} from "../../domain/repositories/blacklist-phone.repository.interface";
import { GetBlacklistPhoneDto } from "../dto/get-blacklist-phone.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { BlacklistPhoneEntity } from "../../domain/entities/blacklist-phone.entity";

/**
 * Use case: Lấy danh sách BlacklistPhones với phân trang và filter
 */
@Injectable()
export class FindBlacklistPhonesUseCase {
  constructor(
    @Inject(BLACKLIST_PHONE_REPOSITORY_TOKEN)
    private readonly blacklistPhoneRepository: IBlacklistPhoneRepository,
  ) {}

  async execute(
    dto: GetBlacklistPhoneDto,
  ): Promise<PaginatedResult<BlacklistPhoneEntity>> {
    const result = await this.blacklistPhoneRepository.findAll({
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}

