import { Inject, Injectable, ConflictException } from "@nestjs/common";
import {
  IBlacklistPhoneRepository,
  BLACKLIST_PHONE_REPOSITORY_TOKEN,
} from "../../domain/repositories/blacklist-phone.repository.interface";
import { CreateBlacklistPhoneDto } from "../dto/create-blacklist-phone.dto";
import { BlacklistPhoneEntity } from "../../domain/entities/blacklist-phone.entity";

/**
 * Use case: Tạo BlacklistPhone mới
 */
@Injectable()
export class CreateBlacklistPhoneUseCase {
  constructor(
    @Inject(BLACKLIST_PHONE_REPOSITORY_TOKEN)
    private readonly blacklistPhoneRepository: IBlacklistPhoneRepository,
  ) {}

  async execute(dto: CreateBlacklistPhoneDto): Promise<BlacklistPhoneEntity> {
    // Kiểm tra xem số điện thoại đã tồn tại chưa
    const existing = await this.blacklistPhoneRepository.findAll({
      search: dto.phone,
      page: 1,
      limit: 1,
    });

    // Kiểm tra exact match
    const exactMatch = existing.data.find((item) => item.phone === dto.phone);
    if (exactMatch) {
      throw new ConflictException(
        `Phone number ${dto.phone} already exists in blacklist`,
      );
    }

    return this.blacklistPhoneRepository.create(dto);
  }
}

