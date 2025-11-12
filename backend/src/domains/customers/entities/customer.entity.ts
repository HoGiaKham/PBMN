import { Column, Entity, Index } from "typeorm";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Customer
 * Quản lý thông tin khách hàng độc lập
 */
@Entity("customers")
@Index(["source", "psid"]) // Index cho lookup nhanh theo source + platform ID
@Index(["source", "zaloId"])
@Index("idx_customers_psid", ["psid"])
@Index("idx_customers_zalo_id", ["zaloId"])
export class CustomerEntity extends BaseSnowflakeEntity {
  @Column({ name: "name" })
  name: string;

  // Source & Type
  @Column({
    type: "enum",
    enum: CustomerSource,
    default: CustomerSource.FACEBOOK,
    name: "source",
  })
  source: CustomerSource; // Nguồn khách hàng (Facebook, Zalo, Website...)

  @Column({
    type: "enum",
    enum: CustomerType,
    default: CustomerType.INDIVIDUAL,
    name: "type",
  })
  type: CustomerType; // Loại khách hàng (Cá nhân, Doanh nghiệp, VIP...)

  @Column({
    type: "enum",
    enum: CustomerStatus,
    default: CustomerStatus.ACTIVE,
    name: "status",
  })
  status: CustomerStatus; // Trạng thái

  // Source IDs - lưu các ID từ các nguồn khác nhau
  @Column({ nullable: true, name: "psid" })
  psid?: string; // Facebook Page-Scoped ID

  @Column({ nullable: true, name: "zalo_id" })
  zaloId?: string; // Zalo User ID

  @Column({ nullable: true, name: "email" })
  email?: string;

  // Phones - Lưu dạng JSON array
  @Column({ type: "json", nullable: true, name: "phones" })
  phones?: string[];

  // Addresses - Lưu dạng JSON array với cấu trúc đầy đủ
  @Column({ type: "json", nullable: true, name: "addresses" })
  addresses?: Array<{
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    isDefault?: boolean;
  }>;

  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string;
}
