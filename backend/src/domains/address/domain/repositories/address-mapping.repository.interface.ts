import {
  AddressMappingEntity,
  AddressType,
} from "../entities/address-mapping.entity";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { SelectQueryBuilder } from "typeorm";

export interface IAddressMappingRepository {
  findById(id: string): Promise<AddressMappingEntity | null>;
  findByInternalId(
    addressType: AddressType,
    internalId: string,
    provider: IntegrationProvider,
  ): Promise<AddressMappingEntity | null>;
  findByProviderAddressId(
    provider: IntegrationProvider,
    providerAddressId: string,
  ): Promise<AddressMappingEntity | null>;
  findByProvider(
    provider: IntegrationProvider,
  ): Promise<AddressMappingEntity[]>;
  findByInternalIdAndType(
    addressType: AddressType,
    internalId: string,
  ): Promise<AddressMappingEntity[]>;
  findByInternalIdsAndType(
    addressType: AddressType,
    internalIds: string[],
  ): Promise<AddressMappingEntity[]>;
  createQueryBuilder(alias: string): SelectQueryBuilder<AddressMappingEntity>;
  create(entity: Partial<AddressMappingEntity>): Promise<AddressMappingEntity>;
  update(id: string, entity: Partial<AddressMappingEntity>): Promise<void>;
  delete(id: string): Promise<void>;
  deleteByInternalId(
    addressType: AddressType,
    internalId: string,
    provider?: IntegrationProvider,
  ): Promise<void>;
}
