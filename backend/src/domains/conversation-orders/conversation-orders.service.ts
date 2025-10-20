import { Inject, Injectable } from "@nestjs/common";
import { ResourceNotFoundException } from "src/common/exceptions";
import { CreateConversationOrderDto } from "./dto/create-conversation-order.dto";
import { UpdateConversationOrderDto } from "./dto/update-conversation-order.dto";
import { ConversationOrderEntity } from "./entities/conversation-order.entity";
import {
  ConversationOrderRepositoryToken,
  IConversationOrderRepository,
} from "./repositories/conversation-order.repository.interface";

/**
 * Service quản lý đơn hàng từ conversations
 * CRUD đầy đủ cho orders
 */
@Injectable()
export class ConversationOrdersService {
  constructor(
    @Inject(ConversationOrderRepositoryToken)
    private readonly orderRepository: IConversationOrderRepository,
  ) {}

  /**
   * Tạo đơn hàng mới
   */
  async create(userId: number, dto: CreateConversationOrderDto): Promise<ConversationOrderEntity> {
    const { estimatedDeliveryDate, ...restDto } = dto;

    const orderData: Partial<ConversationOrderEntity> = {
      ...restDto,
      orderStatus: dto.orderStatus || "pending",
      orderSource: dto.orderSource || "facebook",
      paymentStatus: dto.paymentStatus || "unpaid",
      paymentMethod: dto.paymentMethod || "cod",
      shippingMethod: dto.shippingMethod || "standard",
      discount: dto.discount || 0,
      shippingFee: dto.shippingFee || 0,
      paidAmount: dto.paidAmount || 0,
      createdBy: userId,
    };

    // Parse dates if provided
    if (estimatedDeliveryDate) {
      orderData.estimatedDeliveryDate = new Date(estimatedDeliveryDate);
    }

    return this.orderRepository.create(orderData);
  }

  /**
   * Lấy tất cả đơn hàng
   */
  async findAll(): Promise<ConversationOrderEntity[]> {
    return this.orderRepository.findAllOrders();
  }

  /**
   * Lấy đơn hàng theo ID
   */
  async findById(id: number): Promise<ConversationOrderEntity> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new ResourceNotFoundException("Order", id);
    }
    return order;
  }

  /**
   * Lấy tất cả đơn hàng của một conversation
   */
  async findAllByConversationId(conversationId: string): Promise<ConversationOrderEntity[]> {
    return this.orderRepository.findAllByConversationId(conversationId);
  }

  /**
   * Cập nhật đơn hàng
   */
  async update(
    userId: number,
    id: number,
    dto: UpdateConversationOrderDto,
  ): Promise<ConversationOrderEntity> {
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new ResourceNotFoundException("Order", id);
    }

    const { estimatedDeliveryDate, actualDeliveryDate, ...restDto } = dto;

    const updateData: Partial<ConversationOrderEntity> = {
      ...restDto,
      updatedBy: userId,
    };

    // Parse dates if provided
    if (estimatedDeliveryDate) {
      updateData.estimatedDeliveryDate = new Date(estimatedDeliveryDate);
    }
    if (actualDeliveryDate) {
      updateData.actualDeliveryDate = new Date(actualDeliveryDate);
    }

    // Update status timestamps
    if (dto.orderStatus) {
      switch (dto.orderStatus) {
        case "confirmed":
          updateData.confirmedAt = new Date();
          break;
        case "shipping":
          updateData.shippedAt = new Date();
          break;
        case "delivered":
          updateData.completedAt = new Date();
          updateData.actualDeliveryDate = new Date();
          break;
        case "cancelled":
          updateData.cancelledAt = new Date();
          break;
      }
    }

    await this.orderRepository.update(id, updateData);

    const updated = await this.orderRepository.findById(id);
    if (!updated) {
      throw new ResourceNotFoundException("Order", id);
    }

    return updated;
  }

  /**
   * Xóa đơn hàng
   */
  async delete(id: number): Promise<void> {
    const deleted = await this.orderRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Order", id);
    }
  }
}
