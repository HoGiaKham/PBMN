import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { CustomerEntity, CustomerMetadata, CustomerSourceMetadata } from "./entities/customer.entity";
import { CustomerSource } from "src/shared/enums/customer.enums";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "./repositories/customer.repository.interface";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";
import { GetCustomerDto } from "./dto/get-customer.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { formatPhoneToObject } from "src/common/helper/handle-phone-number.helper";
import { PhoneNumberVariants, ensurePhoneNumberVariants } from "src/shared/types/phone-number-variants.type";

@Injectable()
export class CustomersService {
  constructor(
    @Inject(CUSTOMER_REPOSITORY_TOKEN)
    private readonly customerRepository: ICustomerRepository,
  ) {}

  /**
   * Lấy danh sách customers với phân trang và filter
   */
  async findAll(dto: GetCustomerDto): Promise<PaginatedResult<CustomerEntity>> {
    const result = await this.customerRepository.findAll({
      source: dto.source,
      type: dto.type,
      status: dto.status,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Lấy customer theo ID
   */
  async findById(id: string): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return customer;
  }

  /**
   * Tạo customer mới
   */
  async create(dto: CreateCustomerDto): Promise<CustomerEntity> {
    return this.customerRepository.create(dto);
  }

  /**
   * Cập nhật customer
   */
  async update(id: string, dto: UpdateCustomerDto): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    return this.customerRepository.update(id, dto);
  }

  /**
   * Xóa customer
   */
  async delete(id: string): Promise<void> {
    const customer = await this.customerRepository.findById(id);
    if (!customer) {
      throw new NotFoundException(`Customer with id ${id} not found`);
    }
    await this.customerRepository.delete(id);
  }

  /**
   * Tìm hoặc tạo customer theo PSID (Facebook)
   */
  async findOrCreateByPsid(
    psid: string,
    name?: string,
  ): Promise<CustomerEntity> {
    let customer = await this.customerRepository.findByPsid(psid);

    if (!customer) {
      customer = await this.customerRepository.create({
        source: CustomerSource.FACEBOOK,
        psid,
        name: name || "Unknown Customer",
      });
    }

    return customer;
  }

  /**
   * Đồng bộ thông tin khách hàng từ đơn hàng
   * Tự động tìm hoặc tạo customer và cập nhật thông tin nếu có
   */
  async syncCustomerFromOrder(params: {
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
        const phoneObject = formatPhoneToObject(customerPhone);
        // Kiểm tra xem phone đã tồn tại chưa
        const customer = await this.customerRepository.findById(customerId);
        if (customer) {
          const existingPhones = customer.phones || [];
          const phoneExists = existingPhones.some(
            (p) =>
              p.internationalNumber === phoneObject.internationalNumber ||
              p.formattedNumber === phoneObject.formattedNumber,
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
        await this.update(customerId, updateData);
      }

      const updatedCustomer = await this.findById(customerId);
      return { customerId, customer: updatedCustomer };
    }

    // Nếu không có customerId nhưng có sourcePlatformId, tìm hoặc tạo customer
    if (sourcePlatformId) {
      const customer = await this.findOrCreateByPsid(
        sourcePlatformId,
        customerName,
      );

      // Cập nhật thông tin nếu có
      const updateData: UpdateCustomerDto = {};

      if (customerPhone) {
        const phoneObject = formatPhoneToObject(customerPhone);
        const existingPhones = customer.phones || [];
        const phoneExists = existingPhones.some(
          (p) =>
            p.internationalNumber === phoneObject.internationalNumber ||
            p.formattedNumber === phoneObject.formattedNumber,
        );

        if (!phoneExists) {
          updateData.phones = [...existingPhones, phoneObject];
        }
      }

      if (customerEmail) {
        updateData.email = customerEmail;
      }

      if (Object.keys(updateData).length > 0) {
        await this.update(customer.id, updateData);
        const updatedCustomer = await this.findById(customer.id);
        return { customerId: updatedCustomer.id, customer: updatedCustomer };
      }

      return { customerId: customer.id, customer };
    }

    // Không có customerId và sourcePlatformId
    return { customerId: null, customer: null };
  }

  /**
   * Tìm customer theo số điện thoại hoặc PSID
   * Ưu tiên tìm theo PSID trước, sau đó mới tìm theo số điện thoại
   */
  async findCustomerByPhoneOrPsid(
    phones: PhoneNumberVariants,
    psid?: string,
  ): Promise<CustomerEntity | null> {
    // Ưu tiên tìm theo PSID nếu có
    if (psid) {
      const customerByPsid = await this.customerRepository.findByPsid(psid);
      if (customerByPsid) {
        return customerByPsid;
      }
    }

    // Nếu không tìm thấy theo PSID, tìm theo số điện thoại
    const phoneNumbers = [
      ...phones.international,
      ...phones.national,
      ...phones.raw,
    ];

    if (phoneNumbers.length > 0) {
      return await this.customerRepository.findByPhoneNumbers(phoneNumbers);
    }

    return null;
  }

  /**
   * Cập nhật customer metadata với source mới
   * Nếu customer nhắn tin từ page khác, thêm vào metadata.sources
   */
  async updateCustomerMetadataWithSource(
    customerId: string,
    sourceMetadata: CustomerSourceMetadata,
  ): Promise<CustomerEntity> {
    const customer = await this.findById(customerId);
    const currentMetadata: CustomerMetadata = customer.metadata || { sources: [] };

    // Kiểm tra xem source này đã tồn tại chưa (theo conversationId hoặc psid)
    const existingSources = currentMetadata.sources || [];
    const sourceExists = existingSources.some(
      (s) =>
        s.conversationId === sourceMetadata.conversationId ||
        (s.psid === sourceMetadata.psid && s.pageId === sourceMetadata.pageId),
    );

    if (!sourceExists) {
      // Thêm source mới vào danh sách
      const updatedMetadata: CustomerMetadata = {
        ...currentMetadata,
        sources: [...existingSources, sourceMetadata],
      };

      return await this.update(customerId, { metadata: updatedMetadata });
    }

    return customer;
  }

  /**
   * Cập nhật customer phones với số điện thoại mới
   * Merge với danh sách phones hiện có
   */
  async updateCustomerPhones(
    customerId: string,
    phones: PhoneNumberVariants,
  ): Promise<CustomerEntity> {
    const customer = await this.findById(customerId);
    const existingPhones = customer.phones || [];

    // Chuyển đổi PhoneNumberVariants thành format của customer phones
    const phoneNumbers = ensurePhoneNumberVariants(phones);
    const newPhones: Array<{
      internationalNumber: string;
      formattedNumber: string;
    }> = [];

    // Thêm từ international numbers
    phoneNumbers.international.forEach((phone) => {
      // Tách international number và formatted number
      const formatted = phone.replace(/^\+/, "").replace(/\s/g, "");
      if (
        !existingPhones.some(
          (p) =>
            p.internationalNumber === phone ||
            p.formattedNumber === formatted,
        )
      ) {
        newPhones.push({
          internationalNumber: phone,
          formattedNumber: formatted,
        });
      }
    });

    // Thêm từ national numbers
    phoneNumbers.national.forEach((phone) => {
      // Format national number thành international (giả sử VN: +84)
      const international = phone.startsWith("0")
        ? `+84${phone.substring(1)}`
        : `+84${phone}`;
      const formatted = phone.replace(/\s/g, "");

      if (
        !existingPhones.some(
          (p) =>
            p.internationalNumber === international ||
            p.formattedNumber === formatted,
        ) &&
        !newPhones.some(
          (p) =>
            p.internationalNumber === international ||
            p.formattedNumber === formatted,
        )
      ) {
        newPhones.push({
          internationalNumber: international,
          formattedNumber: formatted,
        });
      }
    });

    if (newPhones.length > 0) {
      return await this.update(customerId, {
        phones: [...existingPhones, ...newPhones],
      });
    }

    return customer;
  }
}
