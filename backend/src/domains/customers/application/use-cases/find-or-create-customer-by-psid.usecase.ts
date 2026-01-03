import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  CustomerEntity,
  CustomerMetadata,
} from "../../domain/entities/customer.entity";
import { CustomerSource } from "src/shared/enums/customer.enums";

/**
 * Use case: Tìm hoặc tạo customer theo PSID (Facebook)
 */
@Injectable()
export class FindOrCreateCustomerByPsidUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  async execute(
    psid: string,
    name?: string,
    pageId?: string,
    conversationId?: string,
  ): Promise<CustomerEntity> {
    // Tìm customer theo psid trong metadata.sources (pageId hiện được dùng như providerId)
    let customer = await this.customerRepository.findByPsidInMetadata(
      psid,
      pageId,
    );

    if (!customer) {
      // Tạo customer mới với metadata chứa source info (providerId thay cho pageId)
      const metadata: CustomerMetadata = {
        sources: [
          {
            providerId: pageId || "",
            conversationId: conversationId || "",
            psid,
          },
        ],
      };
      customer = await this.customerRepository.create({
        source: CustomerSource.FACEBOOK,
        name: name || "Unknown Customer",
        metadata,
      });
    }

    return customer;
  }
}
