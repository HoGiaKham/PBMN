import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { IntegrationProvider } from "src/shared/enums/integration.enums";

/**
 * Loại địa chỉ trong mapping
 */
export enum AddressType {
  PROVINCE = "province",
  DISTRICT = "district",
  WARD = "ward",
}

/**
 * Entity cho Address Mapping
 * Map giữa địa chỉ nội bộ và địa chỉ của các provider (GHN, GHTK, etc.)
 * Đảm bảo mỗi provider address chỉ có 1 mapping
 */
@Entity("address_mappings")
@Index(
  "idx_address_mappings_type_internal_provider",
  ["addressType", "internalId", "provider"],
  { unique: true },
)
@Index(
  "idx_address_mappings_provider_type_address_internal",
  ["provider", "addressType", "providerAddressId", "internalId"],
  { unique: true },
)
@Index("idx_address_mappings_provider_address", [
  "provider",
  "providerAddressId",
])
export class AddressMappingEntity extends BaseSnowflakeEntity {
  /**
   * Loại địa chỉ (province, district, ward)
   */
  @Column({
    type: "enum",
    enum: AddressType,
    name: "address_type",
  })
  addressType: AddressType;

  /**
   * ID địa chỉ trong hệ thống nội bộ (province_id, district_id, hoặc ward_id)
   */
  @Column({ type: "uuid", name: "internal_id" })
  internalId: string;

  /**
   * Provider tích hợp (GHN, GHTK, etc.)
   */
  @Column({
    type: "enum",
    enum: IntegrationProvider,
    name: "provider",
  })
  provider: IntegrationProvider;

  /**
   * ID địa chỉ trong hệ thống provider (ví dụ: provinceId của GHN)
   */
  @Column({ type: "varchar", length: 255, name: "provider_address_id" })
  providerAddressId: string;

  /**
   * Tên địa chỉ trong hệ thống provider (để cache, không bắt buộc)
   */
  @Column({
    type: "varchar",
    length: 255,
    nullable: true,
    name: "provider_address_name",
  })
  providerAddressName?: string;

  /**
   * Metadata bổ sung (JSON) - có thể chứa thông tin khác từ provider
   */
  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;
}
