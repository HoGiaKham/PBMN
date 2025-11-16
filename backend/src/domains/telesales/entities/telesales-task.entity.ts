import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/entities/user.entity";
import { CustomerEntity } from "src/domains/customers/entities/customer.entity";
import { TelesalesTaskStatusEntity } from "./telesales-task-status.entity";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

/**
 * Entity cho Telesales Task
 * Quản lý công việc của telesales với workflow động
 */
@Entity("telesales_task")
@Index("idx_telesales_task_phone", ["phone"]) // Index cho search theo số điện thoại
@Index("idx_telesales_task_status_id", ["statusId"]) // Index cho search theo trạng thái
@Index("idx_telesales_task_assigned_user_id", ["assignedUserId"]) // Index cho search theo user được assign
@Index("idx_telesales_task_ads_user_id", ["adsUserId"]) // Index cho search theo nhân viên ads
@Index("idx_telesales_task_customer_id", ["customerId"]) // Index cho liên kết customer
@Index("idx_telesales_task_source_type", ["sourceType"]) // Index cho search theo nguồn dữ liệu
@Index(["statusId", "assignedUserId"]) // Composite index cho query theo status và user
@Index(["phone", "statusId"]) // Composite index cho query theo phone và status
export class TelesalesTaskEntity extends BaseSnowflakeEntity {
  @Column({ name: "phone", length: 20 })
  phone: string; // Số điện thoại cuối cùng nhận được

  /**
   * Danh sách tất cả số điện thoại đã nhận được (lưu dưới dạng array)
   * VD: ["+84901234567", "+84901234568", "+84901234569"]
   */
  @Column({ type: "jsonb", nullable: true, default: "[]", name: "phones" })
  phones?: string[] | null;

  @Column({ name: "customer_name", nullable: true })
  customerName?: string; // Tên khách hàng

  @Column({ type: "uuid", nullable: true, name: "customer_id" })
  customerId?: string | null; // Liên quan đến customer nếu là khách hàng cũ

  @ManyToOne(() => CustomerEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "customer_id" })
  customer?: CustomerEntity | null;

  @Column({ type: "uuid", name: "assigned_user_id" })
  assignedUserId: string; // User được assign task (người đảm nhận)

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "assigned_user_id" })
  assignedUser: User; // User được assign task

  @Column({ type: "uuid", nullable: true, name: "assigned_by_user_id" })
  assignedByUserId?: string | null; // User assign task (người giao việc)

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by_user_id" })
  assignedByUser?: User | null; // User assign task

  @Column({ type: "uuid", nullable: true, name: "group_user_id" })
  groupUserId?: string | null; // Group user (nếu có)

  @Column({ type: "uuid", nullable: true, name: "ads_user_id" })
  adsUserId?: string | null; // Nhân viên digital marketing ads (tính KPI)

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "ads_user_id" })
  adsUser?: User | null;

  @Column({ type: "uuid", nullable: true, name: "updated_by" })
  updatedBy?: string | null; // User cập nhật cuối cùng

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updatedByUser?: User | null; // User cập nhật cuối cùng

  @Column({ type: "uuid", nullable: true, name: "status_id" })
  statusId?: string | null; // Trạng thái hiện tại (nullable nếu chưa có initial status)

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: true,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "status_id" })
  status?: TelesalesTaskStatusEntity | null;

  /**
   * Nguồn dữ liệu của task
   * Sử dụng enum TelesalesTaskSourceType: facebook_ads, ladi_page, facebook_post
   */
  @Column({
    type: "varchar",
    length: 50,
    nullable: true,
    name: "source_type",
  })
  sourceType?: TelesalesTaskSourceType;

  /**
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   * Lưu dưới dạng JSON để flexible với các nền tảng khác nhau
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any> | null;

  /**
   * Notes của user, lưu dưới dạng array of objects
   * Mỗi note có: content, createdAt, createdBy
   */
  @Column({ type: "jsonb", nullable: true, default: "[]", name: "notes" })
  notes?: Array<{
    content: string;
    createdAt: string;
    createdBy: string;
  }> | null;

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;
}
