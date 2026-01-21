import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { CustomerEntity } from "src/domains/customers/domain/entities/customer.entity";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { ITelesalesFlowAssignmentRepository } from "src/domains/telesale-flow/domain/repositories/telesales-flow-assignment.repository.interface";
import { OrderStatus } from "src/shared/enums/order.enums";
import { TelesalesFlowAssignmentRepositoryToken } from "src/shared/tokens/di.tokens";
import { Repository } from "typeorm";
import { DetermineCustomerDto } from "../dto/determine-customer.dto";

/**
 * Use case: Xác định customer theo phones, psid, hoặc conversationId
 * Kiểm tra customer có telesales-task và có order delivered
 * @returns CustomerEntity | null và thông tin về order delivered
 */
@Injectable()
export class DetermineCustomerUseCase {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly orderRepository: Repository<OrderEntity>,
    @Inject(TelesalesFlowAssignmentRepositoryToken)
    private readonly telesalesFlowRepository: ITelesalesFlowAssignmentRepository,
  ) { }

  async execute(
    dto: DetermineCustomerDto,
  ): Promise<{
    customer: CustomerEntity | null;
    hasDeliveredOrder: boolean;
  }> {
    const { phones, conversationId, channelId, providerId } = dto;

    let flowId = dto.flowId;

    if (channelId && !flowId) {
      const flow = await this.telesalesFlowRepository.findByChannelId(channelId);
      flowId = flow?.id;
    } else if (providerId && !flowId) {
      const flow = await this.telesalesFlowRepository.findByProviderId(providerId);
      flowId = flow?.id;
    }

    let customer: CustomerEntity | null = null;
    let hasDeliveredOrder = false;

    // Tìm customer từ order: join order với customer và task
    // Điều kiện: order status DELIVERED/COMPLETED, task có flowId, và order match với phones/conversationId
    if (flowId) {
      const queryBuilder = this.orderRepository
        .createQueryBuilder("order")
        .innerJoinAndSelect("order.customer", "customer")
        .innerJoin("telesales_task", "task", "task.order_id = order.id")
        .where("order.orderStatus IN (:...statuses)", {
          statuses: [OrderStatus.DELIVERED, OrderStatus.COMPLETED],
        })
        .andWhere("task.flowId = :flowId", { flowId });

      const conditions: string[] = [];
      const parameters: Record<string, any> = {};

      // Điều kiện 1: Tìm theo conversationId trong order hoặc task metadata
      if (conversationId) {
        conditions.push(
          "(order.conversationId = :conversationId OR task.metadata->>'conversationId' = :conversationId)",
        );
        parameters.conversationId = conversationId;
      }

      // Điều kiện 2: Tìm theo phones trong order.customerPhone hoặc task.phones
      if (phones && phones.length > 0) {
        const phoneConditions: string[] = [];
        phones.forEach((phone, index) => {
          const intKey = `phoneInt${index}`;
          const natKey = `phoneNat${index}`;
          parameters[intKey] = phone.international;
          parameters[natKey] = phone.national;

          phoneConditions.push(
            `(
              order.customerPhone = :${intKey} OR
              order.customerPhone = :${natKey} OR
              task.phones::jsonb @> jsonb_build_array(jsonb_build_object('international', CAST(:${intKey} AS TEXT))) OR
              task.phones::jsonb @> jsonb_build_array(jsonb_build_object('national', CAST(:${natKey} AS TEXT)))
            )`,
          );
        });
        if (phoneConditions.length > 0) {
          conditions.push(`(${phoneConditions.join(" OR ")})`);
        }
      }

      // Phải có ít nhất 1 điều kiện (conversationId hoặc phones)
      if (conditions.length > 0) {
        queryBuilder.andWhere(`(${conditions.join(" OR ")})`, parameters);
        queryBuilder.limit(1);

        const order = await queryBuilder.getOne();

        if (order?.customer) {
          customer = order.customer;
          hasDeliveredOrder = true;
        }
      }
    }

    // Nếu chưa tìm thấy customer từ order, tìm từ customerRepository hoặc taskRepository
    // if (!customer) {
    //   // Chuyển PhoneNumberVariants thành format cho customer phones (chỉ cần international và national)
    //   const customerPhones = phones.map((p) => ({
    //     international: p.international,
    //     national: p.national,
    //   }));

    //   // 1. Tìm customer trong customerRepository với OR logic
    //   const customerResult =
    //     await this.customerRepository.findByPhonesOrPsidOrConversationId(
    //       customerPhones,
    //       psid,
    //       conversationId,
    //     );
    //   customer = customerResult.customer;

    //   // 2. Nếu không tìm thấy trong customerRepository, tìm trong taskRepository theo phones
    //   if (!customer && taskPhones.length > 0) {
    //     const task = await this.telesalesTaskRepository.findByPhones(taskPhones);
    //     if (task?.customer) {
    //       customer = task.customer;
    //     }
    //   }
    // }

    return {
      customer,
      hasDeliveredOrder,
    };
  }

}
