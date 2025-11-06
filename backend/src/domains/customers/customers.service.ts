import { Injectable, NotFoundException, Inject } from "@nestjs/common";
import { CustomerEntity } from "./entities/customer.entity";
import { CustomerSource } from "src/shared/enums/customer.enums";
import {
  ICustomerRepository,
  CUSTOMER_REPOSITORY_TOKEN,
} from "./repositories/customer.repository.interface";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";
import { GetCustomerDto } from "./dto/get-customer.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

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
   * Tìm hoặc tạo customer theo Zalo ID
   */
  async findOrCreateByZaloId(
    zaloId: string,
    name?: string,
  ): Promise<CustomerEntity> {
    let customer = await this.customerRepository.findByZaloId(zaloId);

    if (!customer) {
      customer = await this.customerRepository.create({
        source: CustomerSource.ZALO,
        zaloId,
        name: name || "Unknown Customer",
      });
    }

    return customer;
  }
}
