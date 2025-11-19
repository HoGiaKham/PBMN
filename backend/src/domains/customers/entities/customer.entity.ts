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
@Index("idx_customers_psid", ["psid"])
export class CustomerEntity extends BaseSnowflakeEntity {
  @Column({ name: "name" })
  name: string;

  // Source & Type
  @Column({
    type: "enum",
    enum: CustomerSource,
    default: CustomerSource.FACEBOOK,
    nullable: true,
    name: "source",
  })
  source: CustomerSource; // Nguồn khách hàng (Facebook, Zalo, Website...)

  @Column({
    type: "enum",
    enum: CustomerType,
    default: CustomerType.INDIVIDUAL,
    nullable: true,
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

  @Column({ nullable: true, name: "email" })
  email?: string;

  // Phones - Lưu dạng JSON array với số quốc tế và số đã format
  @Column({ type: "json", nullable: true, name: "phones" })
  phones?: Array<{
    internationalNumber: string; // Số điện thoại quốc tế (ví dụ: "+84")
    formattedNumber: string; // Số điện thoại đã format (ví dụ: "098888...")
  }>;

  // Addresses - Lưu dạng JSONB array với cấu trúc đầy đủ
  @Column({ type: "jsonb", nullable: true, name: "addresses" })
  addresses?: Array<{
    address?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    isDefault?: boolean;
  }>;

  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string;

  /**
   * Metadata bổ sung cho customer
   * Lưu thông tin về các nguồn liên hệ và tracking
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: CustomerMetadata | null;
}

/**
 * Metadata type cho Customer
 */
export interface CustomerMetadata {
  /**
   * Danh sách các nguồn liên hệ từ các page khác nhau
   * Mỗi source đại diện cho một lần customer nhắn tin từ một page
   */
  sources?: CustomerSourceMetadata[];
}

/**
 * Metadata cho một nguồn liên hệ cụ thể
 */
export interface CustomerSourceMetadata {
  /**
   * ID của Facebook Page mà customer đã nhắn tin
   */
  pageId: string;

  /**
   * ID của conversation trên Facebook
   */
  conversationId: string;

  /**
   * Facebook Page-Scoped ID của customer trên page này
   */
  psid: string;
}
