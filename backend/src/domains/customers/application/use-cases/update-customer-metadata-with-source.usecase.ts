import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  CustomerEntity,
  CustomerMetadata,
  CustomerSourceMetadata,
} from "../../domain/entities/customer.entity";
import { FindCustomerByIdUseCase } from "./find-customer-by-id.usecase";
import { UpdateCustomerUseCase } from "./update-customer.usecase";

/**
 * Use case: Cập nhật customer metadata với source mới
 * Nếu customer nhắn tin từ page khác, thêm vào metadata.sources
 */
@Injectable()
export class UpdateCustomerMetadataWithSourceUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
    private readonly findCustomerByIdUseCase: FindCustomerByIdUseCase,
    private readonly updateCustomerUseCase: UpdateCustomerUseCase,
  ) {}

  async execute(
    customerId: string,
    sourceMetadata: CustomerSourceMetadata,
  ): Promise<CustomerEntity> {
    const customer = await this.findCustomerByIdUseCase.execute(customerId);
    const currentMetadata: CustomerMetadata = customer.metadata || {
      sources: [],
    };

    // Kiểm tra xem source này đã tồn tại chưa (theo conversationId hoặc psid)
    const existingSources = currentMetadata.sources || [];
    const sourceExists = existingSources.some(
      (s) =>
        s.conversationId === sourceMetadata.conversationId ||
        (s.psid === sourceMetadata.psid &&
          s.providerId === sourceMetadata.providerId),
    );

    if (!sourceExists) {
      // Thêm source mới vào danh sách
      const updatedMetadata: CustomerMetadata = {
        ...currentMetadata,
        sources: [...existingSources, sourceMetadata],
      };

      return await this.updateCustomerUseCase.execute(customerId, {
        metadata: updatedMetadata,
      });
    }

    return customer;
  }
}
