import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";

/**
 * Entity cho Accounting VAT Invoice History
 * Ghi lại lịch sử xuất hóa đơn VAT cho từng đơn hàng
 */
@Entity("accounting_vat_invoice_history")
@Index(["orderId"]) // Index cho query theo order
@Index(["createdAt"]) // Index cho sắp xếp theo thời gian
@Index(["success"]) // Index cho filter theo kết quả
@Index(["orderId", "createdAt"]) // Composite index cho query lịch sử theo order và thời gian
export class AccountingVatInvoiceHistoryEntity extends BaseSnowflakeEntity {
  // ===== RELATION =====
  @Column({ type: "uuid", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  // ===== RESULT =====
  /**
   * Kết quả xuất hóa đơn (thành công hoặc thất bại)
   */
  @Column({ type: "boolean", name: "success" })
  success: boolean;

  /**
   * Thông báo kết quả (thông báo thành công hoặc lỗi)
   */
  @Column({ type: "text", nullable: true, name: "message" })
  message?: string;

  /**
   * Mã lỗi (nếu có lỗi)
   */
  @Column({ type: "varchar", length: 100, nullable: true, name: "error_code" })
  errorCode?: string;

  // ===== PROVIDER INFO =====
  /**
   * Provider được sử dụng (MISA, etc.)
   */
  @Column({ type: "varchar", length: 50, nullable: true, name: "provider" })
  provider?: string;

  /**
   * Flow ID được sử dụng
   */
  @Column({ type: "uuid", nullable: true, name: "flow_id" })
  flowId?: string;

  /**
   * Template ID được sử dụng
   */
  @Column({ type: "varchar", length: 255, nullable: true, name: "template_id" })
  templateId?: string;

  /**
   * Template code được sử dụng
   */
  @Column({ type: "varchar", length: 100, nullable: true, name: "template_code" })
  templateCode?: string;

  // ===== METADATA =====
  /**
   * Invoice ID (nếu xuất hóa đơn thành công)
   */
  @Column({ type: "varchar", length: 255, nullable: true, name: "invoice_id" })
  invoiceId?: string;

  /**
   * Invoice number (nếu xuất hóa đơn thành công)
   */
  @Column({ type: "varchar", length: 100, nullable: true, name: "invoice_number" })
  invoiceNumber?: string;

  /**
   * Invoice series (nếu xuất hóa đơn thành công)
   */
  @Column({ type: "varchar", length: 50, nullable: true, name: "invoice_series" })
  invoiceSeries?: string;

  /**
   * Dữ liệu chi tiết bổ sung (JSON)
   * VD: request payload, response data, error details
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any>;

  // ===== USER =====
  /**
   * ID người dùng thực hiện xuất hóa đơn (nếu có)
   */
  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;
}
