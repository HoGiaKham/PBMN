import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  AddressMappingEntity,
  AddressType,
} from "../entities/address-mapping.entity";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { IAddressMappingRepository } from "./address-mapping.repository.interface";

@Injectable()
export class AddressMappingRepository implements IAddressMappingRepository {
  constructor(
    @InjectRepository(AddressMappingEntity)
    private readonly repository: Repository<AddressMappingEntity>,
  ) {}

  async findById(id: string): Promise<AddressMappingEntity | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByInternalId(
    addressType: AddressType,
    internalId: string,
    provider: IntegrationProvider,
  ): Promise<AddressMappingEntity | null> {
    return this.repository.findOne({
      where: {
        addressType,
        internalId,
        provider,
      },
    });
  }

  async findByProviderAddressId(
    provider: IntegrationProvider,
    providerAddressId: string,
  ): Promise<AddressMappingEntity | null> {
    return this.repository.findOne({
      where: {
        provider,
        providerAddressId,
      },
    });
  }

  async findByProvider(
    provider: IntegrationProvider,
  ): Promise<AddressMappingEntity[]> {
    return this.repository.find({
      where: { provider },
      order: { addressType: "ASC", createdAt: "ASC" },
    });
  }

  async findByInternalIdAndType(
    addressType: AddressType,
    internalId: string,
  ): Promise<AddressMappingEntity[]> {
    return this.repository.find({
      where: {
        addressType,
        internalId,
      },
    });
  }

  async findByInternalIdsAndType(
    addressType: AddressType,
    internalIds: string[],
  ): Promise<AddressMappingEntity[]> {
    if (internalIds.length === 0) return [];
    return this.repository
      .createQueryBuilder("mapping")
      .where("mapping.address_type = :addressType", { addressType })
      .andWhere("mapping.internal_id IN (:...internalIds)", { internalIds })
      .getMany();
  }

  createQueryBuilder(alias: string) {
    return this.repository.createQueryBuilder(alias);
  }

  async create(
    entity: Partial<AddressMappingEntity>,
  ): Promise<AddressMappingEntity> {
    const newEntity = this.repository.create(entity);
    return this.repository.save(newEntity);
  }

  async update(
    id: string,
    entity: Partial<AddressMappingEntity>,
  ): Promise<void> {
    await this.repository.update(id, entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async deleteByInternalId(
    addressType: AddressType,
    internalId: string,
    provider?: IntegrationProvider,
  ): Promise<void> {
    const where: any = {
      addressType,
      internalId,
    };
    if (provider) {
      where.provider = provider;
    }
    await this.repository.delete(where);
  }
}
