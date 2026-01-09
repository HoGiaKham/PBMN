import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { VatInvoiceProvider, VatInvoiceStatus } from "../../application/shared/enums/accounting-vat-invoice.enum";

@Entity("accounting_vat_invoices")
@Index(["invoiceNumber", "invoiceSeries"])
@Index(["lookupCode"])
@Index(["issueDate"])
@Index(["orderId"])
export class AccountingVatInvoiceEntity extends BaseSnowflakeEntity {
  // ===== RELATION =====
  @Column({ type: "uuid", name: "order_id" })
  orderId: string;

  @ManyToOne(() => OrderEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order: OrderEntity;

  // ===== PROVIDER =====
  @Column({
    type: "enum",
    enum: VatInvoiceProvider,
    name: "provider",
  })
  provider: VatInvoiceProvider;

  // ===== INVOICE CORE =====
  @Column({ name: "invoice_id", nullable: true })
  invoiceId?: string;

  @Column({ name: "invoice_number" })
  invoiceNumber: string;

  @Column({ name: "invoice_series" })
  invoiceSeries: string;

  @Column({ name: "lookup_code", nullable: true })
  lookupCode?: string;

  @Column({ type: "timestamptz", name: "issue_date" })
  issueDate: Date;

  // ===== TAX =====
  @Column({ name: "tax_authority_code", nullable: true })
  taxAuthorityCode?: string;

  // ===== STATUS =====
  @Column({
    type: "enum",
    enum: VatInvoiceStatus,
    default: VatInvoiceStatus.ISSUED,
    name: "status",
  })
  status: VatInvoiceStatus;

  // ===== ADJUST / REPLACE =====
  @Column({ type: "uuid", nullable: true, name: "replaced_invoice_id" })
  replacedInvoiceId?: string;

  @ManyToOne(() => AccountingVatInvoiceEntity, { nullable: true })
  @JoinColumn({ name: "replaced_invoice_id" })
  replacedInvoice?: AccountingVatInvoiceEntity;

  // ===== RAW PAYLOAD =====
  @Column({ type: "jsonb", nullable: true, name: "raw_payload" })
  rawPayload?: Record<string, any>;
}
