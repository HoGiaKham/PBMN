import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { UpdateCustomerDto } from "../dto/update-customer.dto";
import { CustomerEntity } from "../../domain/entities/customer.entity";
import { formatPhoneToNewObject } from "src/common/helper/handle-phone-number.helper";
import { FindCustomerByIdUseCase } from "./find-customer-by-id.usecase";
import { UpdateCustomerUseCase } from "./update-customer.usecase";
import { FindOrCreateCustomerByPsidUseCase } from "./find-or-create-customer-by-psid.usecase";

/**
 * Use case: Đồng bộ thông tin khách hàng từ đơn hàng
 * Tự động tìm hoặc tạo customer và cập nhật thông tin nếu có
 */
@Injectable()
export class SyncCustomerFromOrderUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
    private readonly findCustomerByIdUseCase: FindCustomerByIdUseCase,
    private readonly updateCustomerUseCase: UpdateCustomerUseCase,
    private readonly findOrCreateCustomerByPsidUseCase: FindOrCreateCustomerByPsidUseCase,
  ) {}

  async execute(params: {
    customerId?: string | null;
    sourcePlatformId?: string;
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
  }): Promise<{ customerId: string | null; customer: CustomerEntity | null }> {
    const {
      customerId,
      sourcePlatformId,
      customerName,
      customerPhone,
      customerEmail,
    } = params;

    // Nếu đã có customerId, chỉ cập nhật thông tin nếu có thay đổi
    if (customerId) {
      const updateData: UpdateCustomerDto = {};
      let hasUpdate = false;

      if (customerName) {
        updateData.name = customerName;
        hasUpdate = true;
      }

      if (customerPhone) {
        const phoneObject = formatPhoneToNewObject(customerPhone);
        // Kiểm tra xem phone đã tồn tại chưa
        const customer = await this.customerRepository.findById(customerId);
        if (customer) {
          const existingPhones = customer.phones || [];
          const phoneExists = existingPhones.some(
            (p) =>
              p.international === phoneObject.international ||
              p.national === phoneObject.national,
          );

          if (!phoneExists) {
            updateData.phones = [...existingPhones, phoneObject];
            hasUpdate = true;
          }
        } else {
          updateData.phones = [phoneObject];
          hasUpdate = true;
        }
      }

      if (customerEmail) {
        updateData.email = customerEmail;
        hasUpdate = true;
      }

      if (hasUpdate) {
        await this.updateCustomerUseCase.execute(customerId, updateData);
      }

      const updatedCustomer =
        await this.findCustomerByIdUseCase.execute(customerId);
      return { customerId, customer: updatedCustomer };
    }

    // Nếu không có customerId nhưng có sourcePlatformId, tìm hoặc tạo customer
    if (sourcePlatformId) {
      const customer = await this.findOrCreateCustomerByPsidUseCase.execute(
        sourcePlatformId,
        customerName,
      );

      // Cập nhật thông tin nếu có
      const updateData: UpdateCustomerDto = {};

      if (customerPhone) {
        const phoneObject = formatPhoneToNewObject(customerPhone);
        const existingPhones = customer.phones || [];
        const phoneExists = existingPhones.some(
          (p) =>
            p.international === phoneObject.international ||
            p.national === phoneObject.national,
        );

        if (!phoneExists) {
          updateData.phones = [...existingPhones, phoneObject];
        }
      }

      if (customerEmail) {
        updateData.email = customerEmail;
      }

      if (Object.keys(updateData).length > 0) {
        await this.updateCustomerUseCase.execute(customer.id, updateData);
        const updatedCustomer = await this.findCustomerByIdUseCase.execute(
          customer.id,
        );
        return { customerId: updatedCustomer.id, customer: updatedCustomer };
      }

      return { customerId: customer.id, customer };
    }

    // Không có customerId và sourcePlatformId
    return { customerId: null, customer: null };
  }
}
