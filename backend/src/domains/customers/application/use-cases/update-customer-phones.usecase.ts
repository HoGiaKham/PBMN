import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { CustomerEntity } from "../../domain/entities/customer.entity";
import {
  PhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { FindCustomerByIdUseCase } from "./find-customer-by-id.usecase";
import { UpdateCustomerUseCase } from "./update-customer.usecase";

/**
 * Use case: Cập nhật customer phones với số điện thoại mới
 * Merge với danh sách phones hiện có
 */
@Injectable()
export class UpdateCustomerPhonesUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
    private readonly findCustomerByIdUseCase: FindCustomerByIdUseCase,
    private readonly updateCustomerUseCase: UpdateCustomerUseCase,
  ) {}

  async execute(
    customerId: string,
    phones: PhoneNumberVariants,
  ): Promise<CustomerEntity> {
    const customer = await this.findCustomerByIdUseCase.execute(customerId);
    const existingPhones = customer.phones || [];

    // Chuyển đổi PhoneNumberVariants thành format của customer phones
    // PhoneNumberVariants đã là array format [{international, national, raw}, ...]
    // Customer phones chỉ cần {international, national}
    const phoneNumbers = ensurePhoneNumberVariants(phones);
    const newPhones: Array<{
      international: string;
      national: string;
    }> = [];

    phoneNumbers.forEach((phone) => {
      if (
        !existingPhones.some(
          (p) =>
            p.international === phone.international ||
            p.national === phone.national,
        )
      ) {
        newPhones.push({
          international: phone.international,
          national: phone.national,
        });
      }
    });

    if (newPhones.length > 0) {
      return await this.updateCustomerUseCase.execute(customerId, {
        phones: [...existingPhones, ...newPhones],
      });
    }

    return customer;
  }
}
