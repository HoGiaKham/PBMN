import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { OrderEntity } from "./order.entity";

/**
 * Entity cho OrderItem (Chi tiết sản phẩm trong đơn hàng)
 */
@Entity("order_items")
export class OrderItemEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  orderId: string;

  @ManyToOne(() => OrderEntity, (order) => order.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "orderId" })
  order: OrderEntity;

  @Column()
  title: string; // Tên sản phẩm

  @Column({ type: "text", nullable: true })
  subtitle?: string; // Mô tả ngắn

  @Column({ type: "int" })
  quantity: number; // Số lượng

  @Column({ type: "decimal", precision: 15, scale: 2 })
  price: number; // Đơn giá

  @Column({ type: "decimal", precision: 15, scale: 2 })
  total: number; // Thành tiền (quantity * price)

  @Column({ nullable: true })
  imageUrl?: string; // Hình ảnh sản phẩm

  @Column({ nullable: true })
  sku?: string; // Mã SKU sản phẩm

  @Column({ nullable: true })
  productId?: string; // ID sản phẩm (nếu có)

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
