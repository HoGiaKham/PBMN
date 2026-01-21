import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";
import { ConversationAdClickEntity } from "src/domains/conversation-ad-clicks/entities/conversation-ad-click.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { ConversationMetadataResponseDto } from "../dto/conversation-metadata-response.dto";

@Injectable()
export class GetConversationMetadataUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @InjectRepository(ConversationAdClickEntity)
    private readonly adClickRepo: Repository<ConversationAdClickEntity>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly telesalesTaskRepo: Repository<TelesalesTaskEntity>,
    @InjectRepository(OrderEntity)
    private readonly orderRepo: Repository<OrderEntity>,
  ) { }

  /**
   * Execute use case: Lấy metadata của conversation (ads và tasks)
   * @param id ID của conversation entity
   * @param psid PSID từ query param (optional, nếu không có thì lấy từ conversation)
   * @param conversationId ConversationId từ query param (optional, dùng để tìm tasks)
   * @returns ConversationMetadataResponseDto chứa ads và tasks
   */
  async execute(
    id: string,
    psid?: string,
    conversationId?: string,
  ): Promise<ConversationMetadataResponseDto> {
    // 1. Lấy conversation để có psid và channelId
    const conversation = await this.conversationRepository.findById(id);

    if (!conversation) {
      throw new NotFoundException(`Conversation with id ${id} not found`);
    }

    // Sử dụng psid từ query param nếu có, không thì lấy từ conversation
    const targetPsid = psid || conversation.psid;

    // 2. Lấy conversation ad clicks theo psid và channelId
    // 3. Lấy telesales tasks theo conversationId (từ query param) hoặc psid từ metadata
    // conversationId ở đây là conversationId từ query param, không phải id của conversation entity
    const [adClicks, tasks] = await Promise.all([
      this.adClickRepo.find({
        where: {
          psid: targetPsid,
          channelId: conversation.channelId,
        },
        order: { timestamp: "DESC" },
      }),
      this.findTasksByConversationIdOrPsid(conversationId, targetPsid),
    ]);
    // const adClicks = await this.adClickRepo.find({
    //   where: {
    //     psid: targetPsid,
    //     channelId: conversation.channelId,
    //   },
    //   order: { timestamp: "DESC" },
    // });



    // const tasks = await this.findTasksByConversationIdOrPsid(
    //   conversationId,
    //   targetPsid,
    // );

    // 4. Lấy orders dựa trên orderId từ tasks
    const orders = await this.findOrdersByTaskOrderIds(tasks);

    return {
      ads: adClicks,
      tasks: tasks,
      orders: orders,
    };
  }

  /**
   * Tìm tất cả tasks liên quan đến conversationId hoặc psid
   * Query trực tiếp từ repository để lấy tất cả tasks (không chỉ 1 task)
   * @param conversationId ConversationId từ query param (optional)
   * @param psid PSID để tìm tasks
   */
  private async findTasksByConversationIdOrPsid(
    conversationId?: string,
    psid?: string,
  ): Promise<TelesalesTaskEntity[]> {
    const queryBuilder = this.telesalesTaskRepo.createQueryBuilder("task");

    const conditions: string[] = [];
    const parameters: Record<string, any> = {};

    if (conversationId) {
      conditions.push("task.metadata->>'conversationId' = :conversationId");
      parameters.conversationId = conversationId;
    }

    if (psid) {
      conditions.push("task.metadata->>'psid' = :psid");
      parameters.psid = psid;
    }

    if (conditions.length === 0) {
      return [];
    }

    queryBuilder.where(`(${conditions.join(" OR ")})`, parameters);

    // Thêm relations cho creator, updater, assignee (chỉ lấy id và fullName)
    queryBuilder
      .leftJoin("task.assignedUser", "assignedUser")
      .addSelect(["assignedUser.id", "assignedUser.fullName"])
      .leftJoin("task.assignedByUser", "assignedByUser")
      .addSelect(["assignedByUser.id", "assignedByUser.fullName"])
      .leftJoin("task.updatedByUser", "updatedByUser")
      .addSelect(["updatedByUser.id", "updatedByUser.fullName"])
      .leftJoinAndSelect("task.status", "status")
      .leftJoin("task.flow", "flow")
      .addSelect(["flow.id", "flow.name"]);

    queryBuilder.orderBy("task.createdAt", "DESC");

    return queryBuilder.getMany();
  }

  /**
   * Tìm tất cả orders dựa trên orderId từ danh sách tasks
   * @param tasks Danh sách tasks để lấy orderId
   */
  private async findOrdersByTaskOrderIds(
    tasks: TelesalesTaskEntity[],
  ): Promise<OrderEntity[]> {
    // Lấy tất cả orderId từ tasks (loại bỏ null/undefined và duplicate)
    const orderIds = Array.from(
      new Set(
        tasks
          .map((task) => task.orderId)
          .filter((id): id is string => id !== null && id !== undefined),
      ),
    );

    if (orderIds.length === 0) {
      return [];
    }

    // Query orders với relations cần thiết (bao gồm creator và updater)
    return this.orderRepo
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.customer", "customer")
      .leftJoinAndSelect("order.items", "items")
      .leftJoin("order.creator", "creator")
      .addSelect(["creator.id", "creator.fullName"])
      .leftJoin("order.updater", "updater")
      .addSelect(["updater.id", "updater.fullName"])
      .where("order.id IN (:...orderIds)", { orderIds })
      .orderBy("order.createdAt", "DESC")
      .getMany();
  }
}
