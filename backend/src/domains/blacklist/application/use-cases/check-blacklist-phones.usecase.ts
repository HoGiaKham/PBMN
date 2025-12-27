import { Inject, Injectable } from "@nestjs/common";
import {
  IBlacklistPhoneRepository,
  BLACKLIST_PHONE_REPOSITORY_TOKEN,
} from "../../domain/repositories/blacklist-phone.repository.interface";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

/**
 * Use case: Kiểm tra xem các số điện thoại có trong blacklist không
 */
@Injectable()
export class CheckBlacklistPhonesUseCase {
  constructor(
    @Inject(BLACKLIST_PHONE_REPOSITORY_TOKEN)
    private readonly blacklistPhoneRepository: IBlacklistPhoneRepository,
  ) {}

  /**
   * Kiểm tra xem có số điện thoại nào trong danh sách có trong blacklist không
   * @param phoneVariants Mảng các phone variants (international, national, raw)
   * @returns true nếu có ít nhất một số điện thoại trong blacklist, false nếu không có
   */
  async execute(phoneVariants: PhoneNumberVariants): Promise<boolean> {
    if (!phoneVariants || phoneVariants.length === 0) {
      return false;
    }

    // Lấy tất cả các số điện thoại từ variants (international, national, raw)
    const allPhones: string[] = [];
    phoneVariants.forEach((variant) => {
      if (variant.international) {
        allPhones.push(variant.international);
      }
      if (variant.national) {
        allPhones.push(variant.national);
      }
      if (variant.raw) {
        allPhones.push(variant.raw);
      }
    });

    // Loại bỏ duplicate và empty values
    const uniquePhones = Array.from(
      new Set(allPhones.filter((phone) => phone && phone.trim())),
    );

    if (uniquePhones.length === 0) {
      return false;
    }

    // Kiểm tra trong blacklist
    const blacklistedPhones = await this.blacklistPhoneRepository.findBlacklistedPhones(
      uniquePhones,
    );

    return blacklistedPhones.length > 0;
  }
}

