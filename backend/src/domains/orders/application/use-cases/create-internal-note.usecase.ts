import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderRepositoryToken } from "src/shared/tokens/di.tokens";
import { OrderEntity } from "../../domain/entities/order.entity";
import { IOrderRepository } from "../../domain/repositories/order.repository.interface";
import { CreateInternalNoteDto } from "../dto/create-internal-note.dto";
import { User } from "src/domains/users/domain/entities/user.entity";

@Injectable()
export class CreateInternalNoteUseCase {
  constructor(
    @Inject(OrderRepositoryToken)
    private readonly orderRepository: IOrderRepository,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async execute(
    orderId: string,
    userId: string,
    dto: CreateInternalNoteDto,
  ): Promise<OrderEntity> {
    // 1. Lấy order
    const order = await this.orderRepository.findById(orderId);
    if (!order) {
      throw new NotFoundException(`Order with id ${orderId} not found`);
    }

    // 2. Lấy thông tin user
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ["id", "fullName", "username"],
    });

    // 3. Tạo note mới
    const newNote = {
      content: dto.content,
      createdAt: new Date().toISOString(),
      createdBy: userId,
      fullName: user?.fullName || undefined,
      username: user?.username || undefined,
    };

    // 4. Thêm note vào array
    const currentNotes = order.internalNotes || [];
    const updatedNotes = [...currentNotes, newNote];

    // 5. Cập nhật order
    const updatedOrder = await this.orderRepository.update(orderId, {
      internalNotes: updatedNotes,
    });

    return updatedOrder;
  }
}

