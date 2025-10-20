import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

/**
 * Entity cho Đơn hàng (Orders)
 * Quản lý thông tin đơn hàng từ các conversation
 */
@Entity("conversation_order")
export class ConversationOrderEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  conversationId: string;

  @Column()
  psid: string;

  // Thông tin khách hàng
  @Column()
  customerName: string;

  @Column()
  customerId: string;

  @Column()
  phone: string;

  @Column({ type: 'text' })
  address: string;

  // Thông tin đơn hàng
  @Column({
    type: 'enum',
    enum: ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled', 'returned'],
    default: 'pending'
  })
  orderStatus: string;

  @Column({
    type: 'enum',
    enum: ['facebook', 'zalo', 'website', 'phone', 'other'],
    default: 'facebook'
  })
  orderSource: string;

  @Column({ nullable: true })
  sourceId?: string; // ID từ nguồn (ví dụ: Facebook Order ID)

  // Thông tin thanh toán
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalAmount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  discount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  shippingFee: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  paidAmount: number;

  @Column({
    type: 'enum',
    enum: ['unpaid', 'partial', 'paid', 'refunded'],
    default: 'unpaid'
  })
  paymentStatus: string;

  @Column({
    type: 'enum',
    enum: ['cod', 'bank_transfer', 'momo', 'zalopay', 'credit_card', 'other'],
    default: 'cod'
  })
  paymentMethod: string;

  // Thông tin giao hàng
  @Column({
    type: 'enum',
    enum: ['standard', 'express', 'same_day', 'self_pickup'],
    default: 'standard'
  })
  shippingMethod: string;

  @Column({ type: 'timestamp', nullable: true })
  estimatedDeliveryDate?: Date;

  @Column({ type: 'timestamp', nullable: true })
  actualDeliveryDate?: Date;

  @Column({ nullable: true })
  trackingNumber?: string; // Mã vận đơn

  @Column({ nullable: true })
  shippingProvider?: string; // Đơn vị vận chuyển (GHN, GHTK, etc.)

  // Thông tin bổ sung
  @Column({ type: 'text', nullable: true })
  notes?: string; // Ghi chú chung

  @Column({ type: 'text', nullable: true })
  customerNote?: string; // Ghi chú từ khách hàng

  @Column({ type: 'text', nullable: true })
  cancelReason?: string; // Lý do hủy đơn

  @Column({ type: 'timestamp', nullable: true })
  confirmedAt?: Date; // Thời gian xác nhận

  @Column({ type: 'timestamp', nullable: true })
  shippedAt?: Date; // Thời gian giao hàng

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date; // Thời gian hoàn thành

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt?: Date; // Thời gian hủy

  // Người tạo và cập nhật
  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @Column({ nullable: true })
  updatedBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updatedBy" })
  updater?: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

