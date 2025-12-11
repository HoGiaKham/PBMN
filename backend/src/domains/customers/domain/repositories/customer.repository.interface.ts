import { CustomerEntity } from "../entities/customer.entity";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";

export const CUSTOMER_REPOSITORY_TOKEN = "CUSTOMER_REPOSITORY";

export interface ICustomerRepository {
  findAll(params: {
    source?: CustomerSource;
    type?: CustomerType;
    status?: CustomerStatus;
    search?: string;
    hasMultiplePhones?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{
    data: CustomerEntity[];
    total: number;
    page: number;
    limit: number;
  }>;

  findById(id: string): Promise<CustomerEntity | null>;

  create(data: Partial<CustomerEntity>): Promise<CustomerEntity>;

  update(id: string, data: Partial<CustomerEntity>): Promise<CustomerEntity>;

  delete(id: string): Promise<void>;

  findByPsid(psid: string): Promise<CustomerEntity | null>;

  /**
   * Tìm customer theo psid trong metadata.sources
   */
  findByPsidInMetadata(
    psid: string,
    pageId?: string,
  ): Promise<CustomerEntity | null>;

  /**
   * Tìm customer theo danh sách số điện thoại
   * Kiểm tra trong phones array (international hoặc national)
   */
  findByPhoneNumbers(phoneNumbers: string[]): Promise<CustomerEntity | null>;

  /**
   * Tìm customer theo phones (international/national), psid, hoặc conversationId
   * Sử dụng OR logic - chỉ cần một trong các điều kiện khớp
   * @returns CustomerEntity | null và thông tin về cách tìm thấy: 'phone' | 'psid' | 'conversationId' | null
   */
  findByPhonesOrPsidOrConversationId(
    phones: Array<{ international: string; national: string }>,
    psid?: string,
    conversationId?: string,
  ): Promise<{
    customer: CustomerEntity | null;
    foundBy: "phone" | "psid" | "conversationId" | null;
  }>;
}
