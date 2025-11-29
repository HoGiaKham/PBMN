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
@Index("idx_customers_source", ["source"]) // Index cho lookup theo source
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

  @Column({ nullable: true, name: "email" })
  email?: string;

  // Phones - Lưu dạng JSONB array với mỗi object có international và national
  // Mỗi object: { international: string, national: string }
  @Column({
    type: "jsonb",
    nullable: true,
    default: () => "'[]'::jsonb",
    name: "phones",
  })
  phones?: Array<{
    international: string; // Số điện thoại quốc tế (ví dụ: "+8498888...")
    national: string; // Số điện thoại đã format (ví dụ: "098888...")
  }>;

  // Addresses - Lưu dạng JSONB array với cấu trúc đầy đủ
  @Column({ type: "jsonb", nullable: true, name: "addresses" })
  addresses?: Array<{
    address?: string;
    provinceId?: string;
    districtId?: string;
    wardId?: string;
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
   * Provider ID (ID của provider/channel - thay thế pageId)
   * Ví dụ: Facebook Page ID, Zalo OA ID, etc.
   */
  providerId: string;

  /**
   * Channel ID (ID của kênh/trang trong hệ thống)
   */
  channelId?: string;

  /**
   * ID của conversation
   */
  conversationId: string;

  /**
   * Platform-Scoped ID của customer trên provider này
   * Ví dụ: Facebook PSID, Zalo User ID, etc.
   */
  psid: string;

  /**
   * Mảng số điện thoại đã format từ nguồn này
   * Mỗi object: { international: string, national: string }
   */
  phones?: Array<{
    international: string; // Số điện thoại quốc tế (ví dụ: "+8498888...")
    national: string; // Số điện thoại đã format (ví dụ: "098888...")
  }>;
}
