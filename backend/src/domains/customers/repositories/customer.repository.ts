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
        "(customer.name ILIKE :search OR customer.email ILIKE :search OR customer.psid ILIKE :search OR customer.zaloId ILIKE :search)",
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

  async findByZaloId(zaloId: string): Promise<CustomerEntity | null> {
    return this.repository.findOne({
      where: {
        source: CustomerSource.ZALO,
        zaloId,
      },
    });
  }
}
