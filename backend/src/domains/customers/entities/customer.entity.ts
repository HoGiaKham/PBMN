import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import {
  CustomerSource,
  CustomerType,
  CustomerStatus,
} from "src/shared/enums/customer.enums";

/**
 * Entity cho Customer
 * Quản lý thông tin khách hàng độc lập
 */
@Entity("customers")
@Index(["source", "psid"]) // Index cho lookup nhanh theo source + platform ID
@Index(["source", "zaloId"])
export class CustomerEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  name: string;

  // Source & Type
  @Column({
    type: "enum",
    enum: CustomerSource,
    default: CustomerSource.FACEBOOK,
  })
  source: CustomerSource; // Nguồn khách hàng (Facebook, Zalo, Website...)

  @Column({
    type: "enum",
    enum: CustomerType,
    default: CustomerType.INDIVIDUAL,
  })
  type: CustomerType; // Loại khách hàng (Cá nhân, Doanh nghiệp, VIP...)

  @Column({
    type: "enum",
    enum: CustomerStatus,
    default: CustomerStatus.ACTIVE,
  })
  status: CustomerStatus; // Trạng thái

  // Source IDs - lưu các ID từ các nguồn khác nhau
  @Column({ nullable: true })
  @Index()
  psid?: string; // Facebook Page-Scoped ID

  @Column({ nullable: true })
  @Index()
  zaloId?: string; // Zalo User ID

  @Column({ nullable: true })
  email?: string;

  // Phones - Lưu dạng JSON array
  @Column({ type: "json", nullable: true })
  phones?: string[];

  // Addresses - Lưu dạng JSON array với cấu trúc đầy đủ
  @Column({ type: "json", nullable: true })
  addresses?: Array<{
    street1?: string;
    street2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    isDefault?: boolean;
  }>;

  @Column({ type: "text", nullable: true })
  notes?: string;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
