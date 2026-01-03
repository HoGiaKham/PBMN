import { Inject, Injectable } from "@nestjs/common";
import { ICustomerRepository } from "../../domain/repositories/customer.repository.interface";
import { CustomerRepositoryToken } from "src/shared/tokens/di.tokens";
import { CustomerEntity } from "../../domain/entities/customer.entity";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { CustomerSourceMetadata } from "../../domain/entities/customer.entity";
import { FindCustomerByIdUseCase } from "./find-customer-by-id.usecase";
import { UpdateCustomerMetadataWithSourceUseCase } from "./update-customer-metadata-with-source.usecase";
import { UpdateCustomerPhonesUseCase } from "./update-customer-phones.usecase";

/**
 * Use case: Tìm customer theo phones, psid, hoặc conversationId
 * Xử lý logic cập nhật customer dựa trên cách tìm thấy
 * @returns CustomerEntity | null và thông tin về cách tìm thấy
 */
@Injectable()
export class FindAndUpdateCustomerByPhonesOrPsidOrConversationIdUseCase {
  constructor(
    @Inject(CustomerRepositoryToken)
    private readonly customerRepository: ICustomerRepository,
    private readonly findCustomerByIdUseCase: FindCustomerByIdUseCase,
    private readonly updateCustomerMetadataWithSourceUseCase: UpdateCustomerMetadataWithSourceUseCase,
    private readonly updateCustomerPhonesUseCase: UpdateCustomerPhonesUseCase,
  ) {}

  async execute(
    phones: PhoneNumberVariants,
    psid?: string,
    pageId?: string,
    conversationId?: string,
  ): Promise<{
    customer: CustomerEntity | null;
    foundBy: "phone" | "psid" | "conversationId" | null;
  }> {
    // Chuyển PhoneNumberVariants thành format cho customer phones (chỉ cần international và national)
    const customerPhones = phones.map((p) => ({
      international: p.international,
      national: p.national,
    }));

    // Tìm customer với OR logic
    const { customer, foundBy } =
      await this.customerRepository.findByPhonesOrPsidOrConversationId(
        customerPhones,
        psid,
        conversationId,
      );

    if (!customer) {
      return { customer: null, foundBy: null };
    }

    // Xử lý cập nhật dựa trên cách tìm thấy
    if (foundBy === "phone") {
      // Tìm thấy theo số điện thoại: thêm vào metadata.sources với providerId (pageId), conversationId, psid, phones
      if (pageId && conversationId && psid) {
        const sourceMetadata: CustomerSourceMetadata = {
          providerId: pageId,
          conversationId,
          psid,
          phones: customerPhones,
        };
        await this.updateCustomerMetadataWithSourceUseCase.execute(
          customer.id,
          sourceMetadata,
        );
      }
    } else if (foundBy === "psid" || foundBy === "conversationId") {
      // Tìm thấy theo psid hoặc conversationId: cập nhật phones vào root phones và metadata.sources
      if (phones.length > 0) {
        await this.updateCustomerPhonesUseCase.execute(customer.id, phones);
      }
      // Cập nhật metadata.sources nếu có thông tin mới
      if (pageId && conversationId && psid) {
        const sourceMetadata: CustomerSourceMetadata = {
          providerId: pageId,
          conversationId,
          psid,
          phones: customerPhones,
        };
        await this.updateCustomerMetadataWithSourceUseCase.execute(
          customer.id,
          sourceMetadata,
        );
      }
    }

    // Reload customer để lấy dữ liệu mới nhất
    const updatedCustomer = await this.findCustomerByIdUseCase.execute(
      customer.id,
    );
    return { customer: updatedCustomer, foundBy };
  }
}
