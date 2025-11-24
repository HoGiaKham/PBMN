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
import {
  formatPhoneToNewObject,
  PhoneNumberVariants,
  ensurePhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";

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
      hasMultiplePhones: dto.hasMultiplePhones,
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
    pageId?: string,
    conversationId?: string,
  ): Promise<CustomerEntity> {
    // Tìm customer theo psid trong metadata.sources
    let customer = await this.customerRepository.findByPsidInMetadata(psid, pageId);

    if (!customer) {
      // Tạo customer mới với metadata chứa source info
      const metadata: CustomerMetadata = {
        sources: [
          {
            pageId: pageId || "",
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
   * @deprecated Sử dụng findAndUpdateCustomerByPhonesOrPsidOrConversationId thay thế
   */
  async findCustomerByPhoneOrPsid(
    phones: PhoneNumberVariants,
    psid?: string,
  ): Promise<CustomerEntity | null> {
    const customerPhones = phones.map((p) => ({
      international: p.international,
      national: p.national,
    }));

    const { customer } = await this.customerRepository.findByPhonesOrPsidOrConversationId(
      customerPhones,
      psid,
      undefined,
    );

    return customer;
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
      return await this.update(customerId, {
        phones: [...existingPhones, ...newPhones],
      });
    }

    return customer;
  }

  /**
   * Tìm customer theo phones, psid, hoặc conversationId
   * Xử lý logic cập nhật customer dựa trên cách tìm thấy
   * @returns CustomerEntity | null và thông tin về cách tìm thấy
   */
  async findAndUpdateCustomerByPhonesOrPsidOrConversationId(
    phones: PhoneNumberVariants,
    psid?: string,
    pageId?: string,
    conversationId?: string,
  ): Promise<{ customer: CustomerEntity | null; foundBy: 'phone' | 'psid' | 'conversationId' | null }> {
    // Chuyển PhoneNumberVariants thành format cho customer phones (chỉ cần international và national)
    const customerPhones = phones.map((p) => ({
      international: p.international,
      national: p.national,
    }));

    // Tìm customer với OR logic
    const { customer, foundBy } = await this.customerRepository.findByPhonesOrPsidOrConversationId(
      customerPhones,
      psid,
      conversationId,
    );

    if (!customer) {
      return { customer: null, foundBy: null };
    }

    // Xử lý cập nhật dựa trên cách tìm thấy
    if (foundBy === 'phone') {
      // Tìm thấy theo số điện thoại: thêm vào metadata.sources với pageId, conversationId, psid, phones
      if (pageId && conversationId && psid) {
        const sourceMetadata: CustomerSourceMetadata = {
          pageId,
          conversationId,
          psid,
          phones: customerPhones,
        };
        await this.updateCustomerMetadataWithSource(customer.id, sourceMetadata);
      }
    } else if (foundBy === 'psid' || foundBy === 'conversationId') {
      // Tìm thấy theo psid hoặc conversationId: cập nhật phones vào root phones và metadata.sources
      if (phones.length > 0) {
        await this.updateCustomerPhones(customer.id, phones);
      }
      // Cập nhật metadata.sources nếu có thông tin mới
      if (pageId && conversationId && psid) {
        const sourceMetadata: CustomerSourceMetadata = {
          pageId,
          conversationId,
          psid,
          phones: customerPhones,
        };
        await this.updateCustomerMetadataWithSource(customer.id, sourceMetadata);
      }
    }

    // Reload customer để lấy dữ liệu mới nhất
    const updatedCustomer = await this.findById(customer.id);
    return { customer: updatedCustomer, foundBy };
  }
}
