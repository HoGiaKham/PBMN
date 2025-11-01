import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { CustomerEntity } from "./entities/customer.entity";
import { CustomerSource } from "src/shared/enums/customer.enums";

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
  ) {}

  /**
   * Tìm hoặc tạo customer theo PSID (Facebook)
   */
  async findOrCreateByPsid(
    psid: string,
    name?: string,
  ): Promise<CustomerEntity> {
    let customer = await this.customerRepository.findOne({
      where: {
        source: CustomerSource.FACEBOOK,
        psid,
      },
    });

    if (!customer) {
      customer = this.customerRepository.create({
        source: CustomerSource.FACEBOOK,
        psid,
        name: name || "Unknown Customer",
      });
      await this.customerRepository.save(customer);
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
    let customer = await this.customerRepository.findOne({
      where: {
        source: CustomerSource.ZALO,
        zaloId,
      },
    });

    if (!customer) {
      customer = this.customerRepository.create({
        source: CustomerSource.ZALO,
        zaloId,
        name: name || "Unknown Customer",
      });
      await this.customerRepository.save(customer);
    }

    return customer;
  }

  /**
   * Cập nhật thông tin customer
   */
  async update(
    id: string,
    data: Partial<CustomerEntity>,
  ): Promise<CustomerEntity> {
    await this.customerRepository.update(id, data);
    const customer = await this.customerRepository.findOne({ where: { id } });

    if (!customer) {
      throw new Error(`Customer with id ${id} not found`);
    }

    return customer;
  }

  /**
   * Lấy customer theo ID
   */
  async findById(id: string): Promise<CustomerEntity | null> {
    return this.customerRepository.findOne({ where: { id } });
  }
}
