import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import {
  IBlacklistPhoneRepository,
  BLACKLIST_PHONE_REPOSITORY_TOKEN,
} from "../../domain/repositories/blacklist-phone.repository.interface";
import { UpdateBlacklistPhoneDto } from "../dto/update-blacklist-phone.dto";
import { BlacklistPhoneEntity } from "../../domain/entities/blacklist-phone.entity";

/**
 * Use case: Cập nhật BlacklistPhone
 */
@Injectable()
export class UpdateBlacklistPhoneUseCase {
  constructor(
    @Inject(BLACKLIST_PHONE_REPOSITORY_TOKEN)
    private readonly blacklistPhoneRepository: IBlacklistPhoneRepository,
  ) {}

  async execute(
    id: string,
    dto: UpdateBlacklistPhoneDto,
  ): Promise<BlacklistPhoneEntity> {
    // Kiểm tra xem record có tồn tại không bằng cách thử update
    // Nếu phone được update, kiểm tra duplicate
    if (dto.phone) {
      const existing = await this.blacklistPhoneRepository.findAll({
        search: dto.phone,
        page: 1,
        limit: 100,
      });

      const exactMatch = existing.data.find(
        (item) => item.phone === dto.phone && item.id !== id,
      );
      if (exactMatch) {
        throw new ConflictException(
          `Phone number ${dto.phone} already exists in blacklist`,
        );
      }
    }

    try {
      return await this.blacklistPhoneRepository.update(id, dto);
    } catch (error) {
      throw new NotFoundException(`BlacklistPhone with id ${id} not found`);
    }
  }
}
