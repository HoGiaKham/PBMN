import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { CustomerEntity } from "src/domains/customers/domain/entities/customer.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { TelesalesTaskStatusEntity } from "./telesales-task-status.entity";
import { TelesalesTaskActionEntity } from "./telesales-task-action.entity";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import { TelesalesFlowAssignmentEntity } from "src/domains/telesale-flow/domain/entities/telesales-flow-assignment.entity";
import { UserGroupEntity } from "src/domains/user-groups/domain/entities/user-group.entity";

export interface TelesalesTaskMetadata {
  messageId?: string | null;
  conversationId?: string | null;
  psid?: string | null;
  channelId?: string | null;
  providerId?: string | null;
  providerName?: string | null;
  senderName?: string | null;
  text?: string | null;
  receivedAt?: string | null;
  sourceId?: string | null; // ID của source (Hotline hoặc Ladi Page)
  sourceType?: string | null; // Type của source (hotline, ladi_page, facebook_page)
  flowName?: string | null; // Tên của flow
  duplicatePhoneSameChannel?: boolean; // ID Channel này là duplicate số điện thoại từ page khác
  duplicatePhoneDifferentChannel?: boolean; // ID Channel này là duplicate số điện thoại từ page khác
  duplicatePhoneSameFlow?: boolean; // ID Flow này là duplicate số điện thoại từ page khác
  duplicatePhoneDifferentFlow?: boolean; // ID Flow này là duplicate số điện thoại từ page khác
  isFollowUpTask?: boolean; // Đánh dấu task này là follow-up task
  sourceTaskId?: string | null; // ID của task gốc
}

/**
 * Scheduled Action Metadata - Lưu thông tin về các scheduled actions đã được lên lịch
 */
export interface ScheduledActionMetadata {
  /**
   * ID của scheduled action (actionId từ ScheduledAction)
   */
  scheduler: string; // actionId

  /**
   * Job ID từ BullMQ để có thể cancel job này sau (time-based)
   * Với order_status actions sẽ không có jobId
   */
  jobId?: string;

  /**
   * Thời gian sẽ thực hiện (ISO string) - chỉ với time-based actions
   * Tính từ: current time + delayMs
   * Ví dụ: 11h20 + delay 10 phút = 11h30
   */
  time?: string;

  /**
   * Thời gian delay (milliseconds) - chỉ với time-based actions
   */
  delayMs?: number;

  /**
   * ID của activity khi schedule
   */
  activityId: string;

  /**
   * ID của action (actionId từ ScheduledAction)
   */
  actionId: string;

  /**
   * Loại scheduled action: "time" hoặc "order_status"
   */
  actionType?: string;

  /**
   * Trạng thái khi schedule (fromStatusId sau khi chuyển)
   */
  fromStatusId: string;

  /**
   * Trạng thái mục tiêu sẽ chuyển đến
   */
  targetStatusId: string;
}

/**
 * Entity cho Telesales Task
 * Quản lý công việc của telesales với workflow động
 */
@Entity("telesales_task")
@Index("idx_telesales_task_phone", ["phone"]) // Index cho search theo số điện thoại
@Index("idx_telesales_task_status_id", ["statusId"]) // Index cho search theo trạng thái
@Index("idx_telesales_task_action_id", ["actionId"]) // Index cho search theo hành động
@Index("idx_telesales_task_assigned_user_id", ["assignedUserId"]) // Index cho search theo user được assign
@Index("idx_telesales_task_ads_user_id", ["adsUserId"]) // Index cho search theo nhân viên ads
@Index("idx_telesales_task_customer_id", ["customerId"]) // Index cho liên kết customer
@Index("idx_telesales_task_order_id", ["orderId"]) // Index cho liên kết order
@Index("idx_telesales_task_order_created_at", ["orderCreatedAt"]) // Index cho filter theo ngày tạo đơn
@Index("idx_telesales_task_source_type", ["sourceType"]) // Index cho search theo nguồn dữ liệu
@Index("idx_telesales_task_flow_id", ["flowId"]) // Index cho search theo flow
@Index("idx_telesales_task_is_complete", ["isComplete"]) // Filter nhanh theo trạng thái hoàn tất
@Index("idx_telesales_task_created_at", ["createdAt"]) // Order/filter theo ngày tạo
@Index("idx_telesales_task_updated_at", ["updatedAt"]) // Order/filter theo ngày cập nhật
@Index("idx_telesales_task_group_user_id", ["groupUserId"]) // Filter theo group nhanh hơn
@Index("idx_telesales_task_pending_updated", [
  "isPendingInteraction",
  "updatedAt",
]) // Ưu tiên order mặc định
@Index("idx_telesales_task_status_user", ["statusId", "assignedUserId"]) // Composite index cho query theo status và user
@Index("idx_telesales_task_phone_status", ["phone", "statusId"]) // Composite index cho query theo phone và status
export class TelesalesTaskEntity extends BaseSnowflakeEntity {
  @Column({ name: "phone", length: 20 })
  phone: string; // Số điện thoại cuối cùng nhận được

  /**
   * Danh sách tất cả số điện thoại đã nhận được (lưu dưới dạng nhiều định dạng)
   * Mỗi object: { international: string, national: string, raw: string }
   */
  @Column({
    type: "jsonb",
    nullable: true,
    default: [],
    name: "phones",
  })
  phones?: Array<{
    international: string; // Số điện thoại quốc tế (ví dụ: "+8498888...")
    national: string; // Số điện thoại đã format (ví dụ: "098888...")
    raw: string; // Số điện thoại nguyên bản từ tin nhắn
  }> | null;

  @Column({ name: "customer_name", nullable: true })
  customerName?: string; // Tên khách hàng

  @Column({ type: "uuid", nullable: true, name: "customer_id" })
  customerId?: string | null; // Liên quan đến customer nếu là khách hàng cũ

  @ManyToOne(() => CustomerEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "customer_id" })
  customer?: CustomerEntity | null;

  @Column({ type: "uuid", nullable: true, name: "order_id" })
  orderId?: string | null; // Liên quan đến order nếu có đơn hàng

  @ManyToOne(() => OrderEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "order_id" })
  order?: OrderEntity | null;

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "order_created_at",
  })
  orderCreatedAt?: Date | null; // Ngày tạo đơn hàng (chỉ set 1 lần khi tạo đơn)

  @Column({ type: "uuid", nullable: true, name: "assigned_user_id" })
  assignedUserId: string | null; // User được assign task (người đảm nhận)

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_user_id" })
  assignedUser: User | null; // User được assign task

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "assigned_at",
  })
  assignedAt?: Date | null; // Thời gian được assign cho nhân viên

  @Column({ type: "uuid", nullable: true, name: "assigned_by_user_id" })
  assignedByUserId?: string | null; // User assign task (người giao việc)

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by_user_id" })
  assignedByUser?: User | null; // User assign task

  @Column({ type: "uuid", nullable: true, name: "group_user_id" })
  groupUserId?: string | null; // Group user ID (cũng là group ID)

  @ManyToOne(() => UserGroupEntity, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "group_user_id" })
  group?: UserGroupEntity | null; // Group entity

  @Column({ type: "uuid", nullable: true, name: "flow_id" })
  flowId?: string | null; // Flow assignment ID mà task này thuộc về

  @ManyToOne(() => TelesalesFlowAssignmentEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "flow_id" })
  flow?: TelesalesFlowAssignmentEntity | null; // Flow assignment mà task này thuộc về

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

  @Column({ type: "uuid", nullable: true, name: "previous_status_id" })
  previousStatusId?: string | null; // Trạng thái trước đó (chỉ lưu 1 lần, dùng để back về)

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: true,
    onDelete: "RESTRICT",
  })
  @JoinColumn({ name: "previous_status_id" })
  previousStatus?: TelesalesTaskStatusEntity | null;

  @Column({ type: "uuid", nullable: true, name: "action_id" })
  actionId?: string | null;

  @ManyToOne(() => TelesalesTaskActionEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "action_id" })
  action?: TelesalesTaskActionEntity | null;

  @Column({
    type: "boolean",
    name: "is_pending_interaction",
    default: true,
  })
  isPendingInteraction: boolean; // Đánh dấu task chưa được agent tương tác sau khi sinh ra / scheduler chuyển

  @Column({ type: "boolean", name: "is_complete", default: false })
  isComplete: boolean; // Đánh dấu task đã hoàn tất quy trình hay chưa

  @Column({ type: "boolean", name: "is_editable", default: true })
  isEditable: boolean; // Đánh dấu task có thể được edit hay không

  @Column({ type: "boolean", name: "is_old_customer", default: false })
  isOldCustomer: boolean; // Đánh dấu task này thuộc về khách hàng cũ (đã có customerId)

  /**
   * Nguồn dữ liệu của task
   * Sử dụng enum TelesalesTaskSourceType: facebook_ads, ladi_page, facebook_post
   */
  @Column({
    type: "enum",
    enum: TelesalesTaskSourceType,
    nullable: true,
    name: "source_type",
  })
  sourceType?: TelesalesTaskSourceType;

  /**
   * Metadata lưu thông tin linh hoạt (postId, pageId, adsId, etc.)
   * Lưu dưới dạng JSON để flexible với các nền tảng khác nhau
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: TelesalesTaskMetadata | null;

  /**
   * Notes của user, lưu dưới dạng array of objects
   * Mỗi note có: content, createdAt, createdBy, fullName (optional), username (optional)
   */
  @Column({ type: "jsonb", nullable: true, default: "[]", name: "notes" })
  notes?: Array<{
    content: string;
    createdAt: string;
    createdBy: string;
    fullName?: string;
    username?: string;
  }> | null;

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;

  /**
   * Scheduler Metadata - Lưu thông tin về các scheduled actions đã được lên lịch
   * Mảng các scheduled actions với thời gian sẽ thực hiện
   * Khi user update status thủ công, metadata này sẽ được reset
   */
  @Column({
    type: "jsonb",
    nullable: true,
    default: "[]",
    name: "scheduler_metadata",
  })
  schedulerMetadata?: ScheduledActionMetadata[] | null;
}
