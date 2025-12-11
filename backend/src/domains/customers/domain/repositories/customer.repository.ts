import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CustomerEntity } from "../entities/customer.entity";
import { ICustomerRepository } from "./customer.repository.interface";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";

@Injectable()
export class CustomerRepository implements ICustomerRepository {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly repository: Repository<CustomerEntity>,
  ) {}

  async findAll(params: {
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
  }> {
    const {
      source,
      type,
      status,
      search,
      hasMultiplePhones,
      page = 1,
      limit = 20,
    } = params;

    const queryBuilder = this.repository.createQueryBuilder("customer");

    if (source) {
      queryBuilder.andWhere("customer.source = :source", { source });
    }

    if (type) {
      queryBuilder.andWhere("customer.type = :type", { type });
    }

    if (status) {
      queryBuilder.andWhere("customer.status = :status", { status });
    }

    if (search) {
      queryBuilder.andWhere(
        `(
          customer.name ILIKE :search OR 
          customer.email ILIKE :search OR
          EXISTS (
            SELECT 1 FROM jsonb_array_elements(customer.phones) AS phone
            WHERE phone->>'international' ILIKE :search OR phone->>'national' ILIKE :search
          )
        )`,
        { search: `%${search}%` },
      );
    }

    if (hasMultiplePhones === true) {
      // Lọc khách hàng có 2 số điện thoại trở lên
      queryBuilder.andWhere(
        "jsonb_array_length(COALESCE(customer.phones, '[]'::jsonb)) >= 2",
      );
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit).orderBy("customer.createdAt", "DESC");

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      total,
      page,
      limit,
    };
  }

  async findById(id: string): Promise<CustomerEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async create(data: Partial<CustomerEntity>): Promise<CustomerEntity> {
    const customer = this.repository.create(data);
    return this.repository.save(customer);
  }

  async update(
    id: string,
    data: Partial<CustomerEntity>,
  ): Promise<CustomerEntity> {
    await this.repository.update(id, data);
    const customer = await this.repository.findOne({ where: { id } });
    if (!customer) {
      throw new Error(`Customer with id ${id} not found`);
    }
    return customer;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async findByPsid(psid: string): Promise<CustomerEntity | null> {
    // Deprecated: psid không còn ở root level, sử dụng findByPsidInMetadata
    return this.findByPsidInMetadata(psid);
  }

  async findByPsidInMetadata(
    psid: string,
    pageId?: string,
  ): Promise<CustomerEntity | null> {
    const queryBuilder = this.repository.createQueryBuilder("customer");

    // Tìm trong metadata.sources[].psid
    if (pageId) {
      queryBuilder.where(`customer.metadata->'sources' @> :sourceFilter`, {
        sourceFilter: JSON.stringify([{ psid, pageId }]),
      });
    } else {
      queryBuilder.where(`customer.metadata->'sources' @> :sourceFilter`, {
        sourceFilter: JSON.stringify([{ psid }]),
      });
    }

    return queryBuilder.getOne();
  }

  async findByPhoneNumbers(
    phoneNumbers: string[],
  ): Promise<CustomerEntity | null> {
    if (!phoneNumbers || phoneNumbers.length === 0) {
      return null;
    }

    // Query để tìm customer có bất kỳ số điện thoại nào trong danh sách
    // Sử dụng JSONB query để tìm trong phones array
    const queryBuilder = this.repository.createQueryBuilder("customer");

    // Tạo danh sách số điện thoại đã normalize (bao gồm cả với và không có dấu +)
    const normalizedPhones = new Set<string>();
    phoneNumbers.forEach((phone) => {
      if (phone) {
        const trimmed = phone.trim();
        normalizedPhones.add(trimmed);
        // Thêm version không có dấu +
        if (trimmed.startsWith("+")) {
          normalizedPhones.add(trimmed.substring(1));
        } else {
          normalizedPhones.add(`+${trimmed}`);
        }
      }
    });

    // Tạo điều kiện OR cho mỗi số điện thoại đã normalize
    const phoneArray = Array.from(normalizedPhones);
    const conditions: string[] = [];
    const parameters: Record<string, string> = {};

    phoneArray.forEach((phone, index) => {
      const intKey = `phoneInt${index}`;
      const fmtKey = `phoneFmt${index}`;
      parameters[intKey] = phone;
      parameters[fmtKey] = phone;

      // Fix: Cast parameters thành text để PostgreSQL xác định được kiểu dữ liệu
      // Tìm trong international hoặc national
      conditions.push(
        `(
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${fmtKey} AS TEXT)))
        )`,
      );
    });

    if (conditions.length === 0) {
      return null;
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    return queryBuilder.getOne();
  }

  async findByPhonesOrPsidOrConversationId(
    phones: Array<{ international: string; national: string }>,
    psid?: string,
    conversationId?: string,
  ): Promise<{
    customer: CustomerEntity | null;
    foundBy: "phone" | "psid" | "conversationId" | null;
  }> {
    const queryBuilder = this.repository.createQueryBuilder("customer");
    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    // Điều kiện 1: Tìm theo phones (international hoặc national)
    if (phones.length > 0) {
      const phoneConditions: string[] = [];
      phones.forEach((phone, index) => {
        const intKey = `phoneInt${index}`;
        const natKey = `phoneNat${index}`;
        parameters[intKey] = phone.international;
        parameters[natKey] = phone.national;

        // Fix: Cast parameters thành text để PostgreSQL xác định được kiểu dữ liệu
        phoneConditions.push(
          `(
            customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
            customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS TEXT)))
          )`,
        );
      });
      if (phoneConditions.length > 0) {
        conditions.push(`(${phoneConditions.join(" OR ")})`);
      }
    }

    // Điều kiện 2: Tìm theo psid trong metadata.sources
    // Fix: Cast parameter thành text để PostgreSQL xác định được kiểu dữ liệu
    if (psid) {
      const psidKey = "psid";
      parameters[psidKey] = psid;
      conditions.push(
        `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('psid', CAST(:${psidKey} AS TEXT)))`,
      );
    }

    // Điều kiện 3: Tìm theo conversationId trong metadata.sources
    // Fix: Cast parameter thành text để PostgreSQL xác định được kiểu dữ liệu
    if (conversationId) {
      const convKey = "conversationId";
      parameters[convKey] = conversationId;
      conditions.push(
        `customer.metadata->'sources' @> jsonb_build_array(jsonb_build_object('conversationId', CAST(:${convKey} AS TEXT)))`,
      );
    }

    if (conditions.length === 0) {
      return { customer: null, foundBy: null };
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);
    queryBuilder.limit(1); // Chỉ lấy 1 kết quả

    const customer = await queryBuilder.getOne();

    if (!customer) {
      return { customer: null, foundBy: null };
    }

    // Xác định cách tìm thấy customer
    let foundBy: "phone" | "psid" | "conversationId" | null = null;

    // Kiểm tra theo thứ tự ưu tiên: conversationId > psid > phone
    if (conversationId) {
      const sources = customer.metadata?.sources || [];
      const foundByConv = sources.some(
        (s: any) => s.conversationId === conversationId,
      );
      if (foundByConv) {
        foundBy = "conversationId";
      }
    }

    if (!foundBy && psid) {
      const sources = customer.metadata?.sources || [];
      const foundByPsid = sources.some((s: any) => s.psid === psid);
      if (foundByPsid) {
        foundBy = "psid";
      }
    }

    if (!foundBy && phones.length > 0) {
      const customerPhones = customer.phones || [];
      const foundByPhone = phones.some((phone) =>
        customerPhones.some(
          (cp: any) =>
            cp.international === phone.international ||
            cp.national === phone.national,
        ),
      );
      if (foundByPhone) {
        foundBy = "phone";
      }
    }

    return { customer, foundBy };
  }
}
