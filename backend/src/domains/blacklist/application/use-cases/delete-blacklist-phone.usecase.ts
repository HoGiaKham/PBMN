import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  IBlacklistPhoneRepository,
  BLACKLIST_PHONE_REPOSITORY_TOKEN,
} from "../../domain/repositories/blacklist-phone.repository.interface";

/**
 * Use case: Xóa BlacklistPhone
 */
@Injectable()
export class DeleteBlacklistPhoneUseCase {
  constructor(
    @Inject(BLACKLIST_PHONE_REPOSITORY_TOKEN)
    private readonly blacklistPhoneRepository: IBlacklistPhoneRepository,
  ) {}

  async execute(id: string): Promise<void> {
    try {
      await this.blacklistPhoneRepository.delete(id);
    } catch (error) {
      throw new NotFoundException(`BlacklistPhone with id ${id} not found`);
    }
  }
}

