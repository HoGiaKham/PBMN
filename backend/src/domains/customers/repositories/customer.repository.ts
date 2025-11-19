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
    page?: number;
    limit?: number;
  }): Promise<{
    data: CustomerEntity[];
    total: number;
    page: number;
    limit: number;
  }> {
    const { source, type, status, search, page = 1, limit = 20 } = params;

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
        "(customer.name ILIKE :search OR customer.email ILIKE :search OR customer.psid ILIKE :search)",
        { search: `%${search}%` },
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
    return this.repository.findOne({
      where: {
        source: CustomerSource.FACEBOOK,
        psid,
      },
    });
  }

  async findByPhoneNumbers(phoneNumbers: string[]): Promise<CustomerEntity | null> {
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

      // Tìm trong internationalNumber hoặc formattedNumber
      conditions.push(
        `(
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('internationalNumber', :${intKey})) OR
          customer.phones::jsonb @> jsonb_build_array(jsonb_build_object('formattedNumber', :${fmtKey}))
        )`,
      );
    });

    if (conditions.length === 0) {
      return null;
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    return queryBuilder.getOne();
  }
}
