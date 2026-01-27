import { DistrictEntity } from "src/domains/address/domain/entities/district.entity";
import { ProvinceEntity } from "src/domains/address/domain/entities/province.entity";
import { WardEntity } from "src/domains/address/domain/entities/ward.entity";
import { CustomerEntity } from "src/domains/customers/domain/entities/customer.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import {
  OrderStatus,
  OrderType,
  PaymentMethod,
  PaymentStatus,
} from "src/shared/enums/order.enums";
import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { OrderHistoryEntity } from "./order-history.entity";
import { OrderItemEntity } from "./order-item.entity";
import { OrderShipmentEntity } from "./order-shipment.entity";

/**
 * Entity cho Order (Đơn hàng)
 * Refactored version - Tối ưu performance và mở rộng
 */
@Entity("orders")
@Index(["conversationId", "orderType"]) // Index cho query performance
@Index(["customerId"]) // Index cho customer lookup
@Index(["orderStatus", "createdAt"]) // Index cho filtering
@Index("idx_orders_conversation_id", ["conversationId"])
@Index("idx_orders_channel_id", ["channelId"])
@Index("idx_orders_created_at_desc", ["createdAt"])
export class OrderEntity extends BaseSnowflakeEntity {
  @Column({
    type: "int",
    generated: "increment",
    unique: true,
    name: "order_number",
  })
  orderNumber: number; // Số thứ tự tăng dần hiển thị trên UI

  @Column({
    type: "varchar",
    length: 100,
    nullable: true,
    name: "source_order_code",
  })
  sourceOrderCode?: string;

  // ============ SOURCE INFORMATION ============
  /**
   * Loại đơn hàng (inbox, facebook, website, etc.)
   */
  @Column({
    type: "enum",
    enum: OrderType,
    default: OrderType.INBOX,
    name: "order_type",
  })
  orderType: OrderType;

  /**
   * ID của conversation (nếu từ inbox)
   * Nullable vì có thể tạo từ nguồn khác
   */
  @Column({ nullable: true, name: "conversation_id" })
  conversationId?: string;

  /**
   * Source platform ID (Facebook PSID, Zalo ID, etc.)
   */
  @Column({ nullable: true, name: "source_platform_id" })
  sourcePlatformId?: string;

  /**
   * External order ID (nếu sync từ hệ thống khác)
   */
  @Column({ nullable: true, name: "external_order_id" })
  externalOrderId?: string;

  /**
   * Channel ID (kênh/trang nơi đơn hàng được tạo)
   */
  @Column({ type: "uuid", nullable: true, name: "channel_id" })
  channelId?: string | null;

  // ============ CUSTOMER INFORMATION ============
  @Column({ type: "uuid", nullable: true, name: "customer_id" })
  customerId: string | null;

  @ManyToOne(() => CustomerEntity, { nullable: true, onDelete: "RESTRICT" })
  @JoinColumn({ name: "customer_id" })
  customer: CustomerEntity | null;

  /**
   * Số điện thoại của khách hàng tại thời điểm tạo đơn
   * Lưu riêng để không phụ thuộc hoàn toàn vào customer data
   */
  @Column({ nullable: true, name: "customer_phone" })
  customerPhone?: string;

  /**
   * Mã số thuế của khách hàng
   */
  @Column({
    type: "varchar",
    length: 50,
    nullable: true,
    name: "customer_tax_code",
  })
  customerTaxCode?: string | null;

  /**
   * Vô hiệu hóa tự động tạo hóa đơn
   * false (mặc định): Luôn tự động tạo hóa đơn
   * true: Không tự động tạo hóa đơn
   */
  @Column({ type: "boolean", default: false, name: "disable_generate_invoice" })
  disableGenerateInvoice: boolean;

  // ============ ORDER STATUS ============
  @Column({
    type: "enum",
    enum: OrderStatus,
    default: OrderStatus.NEW,
    name: "order_status",
  })
  orderStatus: OrderStatus;

  /**
   * Thời điểm thay đổi trạng thái lần cuối
   * Dùng để kiểm soát việc webhook nhận các message update trạng thái bị lệch thời gian
   */
  @Column({ type: "timestamptz", nullable: true, name: "status_changed_at" })
  statusChangedAt?: Date | null;

  /**
   * Thời điểm xác nhận đơn hàng (khi orderStatus = CONFIRMED)
   */
  @Column({ type: "timestamptz", nullable: true, name: "confirmed_at" })
  confirmedAt?: Date | null;

  /**
   * Thời điểm hoàn thành đơn hàng (khi orderStatus = COMPLETED)
   */
  @Column({ type: "timestamptz", nullable: true, name: "completed_at" })
  completedAt?: Date | null;

  // ============ ORDER ITEMS ============
  @OneToMany(() => OrderItemEntity, (item) => item.order, { cascade: true })
  items: OrderItemEntity[];

  // ============ ORDER SHIPMENTS ============
  /**
   * Current/Active shipment ID
   * Link đến vận đơn hiện tại/đang hoạt động
   */
  @Column({ type: "uuid", nullable: true, name: "current_shipment_id" })
  currentShipmentId?: string | null;

  @ManyToOne(() => OrderShipmentEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "current_shipment_id" })
  currentShipment?: OrderShipmentEntity | null;

  /**
   * Last shipment ID (khi bị hủy)
   * Link đến vận đơn gần nhất (có thể đã hủy)
   */
  @Column({ type: "uuid", nullable: true, name: "last_shipment_id" })
  lastShipmentId?: string | null;

  @ManyToOne(() => OrderShipmentEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "last_shipment_id" })
  lastShipment?: OrderShipmentEntity | null;

  /**
   * All shipments của order (history)
   */
  @OneToMany(() => OrderShipmentEntity, (shipment) => shipment.order, {
    cascade: true,
  })
  shipments: OrderShipmentEntity[];

  /**
   * History của order (lịch sử thay đổi)
   */
  @OneToMany(() => OrderHistoryEntity, (history) => history.order, {
    cascade: true,
  })
  history: OrderHistoryEntity[];

  // ============ PRICING ============
  /**
   * Tổng tiền sản phẩm (sum of items total)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "subtotal",
  })
  subtotal: number;

  /**
   * Giảm giá
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "discount",
  })
  discount: number;

  /**
   * Phí vận chuyển
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "shipping_fee",
  })
  shippingFee: number;

  /**
   * Thuế (nếu có)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "tax",
  })
  tax: number;

  /**
   * Tổng tiền cuối cùng (subtotal - discount + shippingFee + tax)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "total_amount",
  })
  totalAmount: number;

  // ============ PAYMENT INFORMATION ============
  @Column({
    type: "enum",
    enum: PaymentStatus,
    default: PaymentStatus.UNPAID,
    nullable: true,
    name: "payment_status",
  })
  paymentStatus?: PaymentStatus;

  @Column({
    type: "enum",
    enum: PaymentMethod,
    default: PaymentMethod.COD,
    nullable: true,
    name: "payment_method",
  })
  paymentMethod?: PaymentMethod;

  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "paid_amount",
    nullable: true,
  })
  paidAmount?: number;

  @Column({ type: "timestamptz", nullable: true, name: "paid_at" })
  paidAt?: Date;

  /**
   * Số tiền COD (Collect On Delivery)
   */
  @Column({
    type: "decimal",
    precision: 15,
    scale: 2,
    default: 0,
    name: "cod_amount",
    nullable: true,
  })
  codAmount?: number;

  // ============ SHIPPING INFORMATION ============
  @Column({
    type: "varchar",
    length: 500,
    nullable: true,
    name: "shipping_address_line",
  })
  shippingAddressLine?: string;

  @Column({ type: "uuid", nullable: true, name: "shipping_province_id" })
  shippingProvinceId?: string;

  @ManyToOne(() => ProvinceEntity, { nullable: true })
  @JoinColumn({ name: "shipping_province_id" })
  shippingProvince?: ProvinceEntity;

  @Column({ type: "uuid", nullable: true, name: "shipping_district_id" })
  shippingDistrictId?: string;

  @ManyToOne(() => DistrictEntity, { nullable: true })
  @JoinColumn({ name: "shipping_district_id" })
  shippingDistrict?: DistrictEntity;

  @Column({ type: "uuid", nullable: true, name: "shipping_ward_id" })
  shippingWardId?: string;

  @ManyToOne(() => WardEntity, { nullable: true })
  @JoinColumn({ name: "shipping_ward_id" })
  shippingWard?: WardEntity;

  @Column({
    type: "varchar",
    length: 10,
    default: "VN",
    name: "shipping_country",
  })
  shippingCountry: string;

  @Column({
    type: "decimal",
    precision: 12,
    scale: 2,
    default: 0,
    name: "total_weight",
  })
  totalWeight: number;

  // ============ NOTES ============
  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string; // Ghi chú nội bộ

  @Column({ type: "text", nullable: true, name: "customer_note" })
  customerNote?: string; // Ghi chú từ khách hàng

  /**
   * Ghi chú nội bộ dạng array (tương tự telesales task notes)
   * Mỗi note có: content, createdAt, createdBy, fullName, username
   */
  @Column({ type: "jsonb", nullable: true, default: "[]", name: "internal_notes" })
  internalNotes?: Array<{
    content: string;
    createdAt: string;
    createdBy: string;
    fullName?: string;
    username?: string;
  }> | null;

  /**
   * Đánh dấu đơn hàng cần xử lý gấp
   */
  @Column({ type: "boolean", default: false, name: "is_urgent" })
  isUrgent: boolean;

  /**
   * Thời điểm xuất hóa đơn GTGT
   */
  @Column({
    type: "timestamptz",
    nullable: true,
    name: "vat_invoiced_at",
  })
  vatInvoicedAt?: Date | null;

  /**
   * Thời điểm xuất hóa đơn GTGT
   */
  @Column({
    type: "timestamptz",
    nullable: true,
    name: "vat_invoiced_by",
  })
  vatInvoicedBy?: string | null;

  /**
   * Thời điểm xuất hóa đơn GTGT
   */
  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "vat_invoiced_by" })
  vatInvoicedUser?: User | null;


  @Column({ type: "text", nullable: true, name: "cancel_reason" })
  cancelReason?: string; // Lý do hủy

  /**
   * Đánh dấu khách hàng là khách cũ hay khách mới
   * true: khách hàng đã tồn tại trong database trước khi tạo đơn
   * false: khách hàng mới được tạo khi tạo đơn này
   * Chỉ được set khi tạo đơn, không thay đổi khi update
   */
  @Column({ type: "boolean", default: false, name: "is_old_customer" })
  isOldCustomer: boolean;

  // ============ USER TRACKING ============
  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;

  @Column({ type: "uuid", nullable: true, name: "updated_by" })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updater?: User;

  /**
   * ID của user được gán đơn hàng (assigned user)
   * Dùng để gán đơn hàng cho nhân viên xử lý
   */
  @Column({ type: "uuid", nullable: true, name: "assigned_user_id" })
  assignedUserId?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_user_id" })
  assignedUser?: User | null;

  @Column({ type: "jsonb", nullable: true, name: "import_metadata" })
  importMetadata?: Record<string, any> | null;

  @Column({ type: "jsonb", nullable: true, name: "conversion_metadata" })
  conversionMetadata?: {
    conversion: boolean;
    date: string; // ISO date string
  } | null;

  // ============ EDITABLE FLAG ============
  /**
   * Có thể chỉnh sửa đơn hàng tiếp không
   * false: đơn hàng đã được xác nhận/đang xử lý, không thể chỉnh sửa
   * true: đơn hàng vẫn có thể chỉnh sửa
   */
  @Column({ type: "boolean", default: true, name: "is_editable" })
  isEditable: boolean;

  /**
   * Cần kiểm tra đơn hàng tiếp không
   * false: đơn hàng không cần kiểm tra
   * true: đơn hàng cần kiểm tra
   */
  @Column({ type: "boolean", default: false, name: "need_check" })
  needCheck: boolean;

  // ============ SOFT DELETE ============
  /**
   * Ngày xóa (soft delete)
   * null: đơn hàng chưa bị xóa
   * Date: đơn hàng đã bị xóa vào thời điểm này
   */
  @DeleteDateColumn({ type: "timestamptz", nullable: true, name: "deleted_at" })
  deletedAt?: Date | null;

  /**
   * ID người dùng xóa đơn hàng (nếu có)
   */
  @Column({ type: "uuid", nullable: true, name: "deleted_by" })
  deletedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "deleted_by" })
  deleter?: User | null;
}
