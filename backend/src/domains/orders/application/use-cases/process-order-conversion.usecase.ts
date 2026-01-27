import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { OrderEntity } from "../../domain/entities/order.entity";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { AccountChannelRole } from "src/domains/channels/types/enums/account-channel-role.enum";
import { OrderStatus } from "src/shared/enums/order.enums";
import { SendConversionPurchaseUseCase } from "src/domains/facebook-domain/facebook-conversion/application/use-cases/send-conversion-purchase.usecase";

/**
 * Use case: Xử lý conversion order
 * Lấy order và task, validate, lấy token, gọi Facebook Conversion API và cập nhật order
 */
@Injectable()
export class ProcessOrderConversionUseCase {
  private readonly logger = new Logger(ProcessOrderConversionUseCase.name);

  constructor(
    @InjectRepository(OrderEntity)
    private readonly orderRepository: Repository<OrderEntity>,
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepository: Repository<TelesalesTaskEntity>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepository: Repository<AccountChannel>,
    private readonly sendConversionPurchaseUseCase: SendConversionPurchaseUseCase,
  ) {}

  /**
   * Execute use case: Xử lý conversion order
   * @param orderId - ID của order cần xử lý conversion
   * @returns Kết quả xử lý conversion
   */
  async execute(orderId: string): Promise<{
    ok: boolean;
    description?: string;
    result?: any;
    metadata?: any;
    error?: string;
  }> {
    try {
      this.logger.log(`Processing conversion order for orderId: ${orderId}`);

      // 1. Check order có tồn tại không
      const order = await this.orderRepository.findOne({
        where: { id: orderId },
      });

      if (!order) {
        this.logger.warn(`Order ${orderId} not found`);
        return {
          ok: false,
          description: `Order ${orderId} not found`,
        };
      }

      // 2. Check status có phải CONFIRMED không
      if (order.orderStatus !== OrderStatus.CONFIRMED) {
        this.logger.warn(
          `Order status is ${order.orderStatus}, not CONFIRMED for orderId: ${orderId}`,
        );
        return {
          ok: false,
          description: `Order status is ${order.orderStatus}, not CONFIRMED`,
        };
      }

      // 3. Check conversionMetadata đã true chưa
      if (order.conversionMetadata?.conversion === true) {
        this.logger.warn(`Order ${orderId} conversion already processed`);
        return {
          ok: true,
          description: `Order ${orderId} conversion already processed`,
        };
      }

      // 4. Tìm task từ orderId
      const task = await this.taskRepository.findOne({
        where: { orderId },
      });

      if (!task) {
        this.logger.warn(`Task not found for orderId: ${orderId}`);
        return {
          ok: false,
          description: `Task not found for orderId: ${orderId}`,
        };
      }

      // 5. Lấy channelId từ task metadata
      const channelId = task.metadata?.channelId;
      if (!channelId) {
        this.logger.warn(
          `Task has no channelId in metadata for orderId: ${orderId}`,
        );
        return {
          ok: false,
          description: `Task has no channelId in metadata`,
        };
      }

      // 6. Lấy thông tin accountChannel để có accessToken và providerId (pageId)
      const accountChannel = await this.accountChannelRepository
        .createQueryBuilder("ac")
        .leftJoinAndSelect("ac.channel", "channel")
        .where("ac.channelId = :channelId", { channelId })
        .andWhere("ac.isActive = :isActive", { isActive: true })
        .andWhere("ac.roles::jsonb ? :role", {
          role: AccountChannelRole.AD_OWNER,
        })
        .getOne();

      if (!accountChannel) {
        return {
          ok: false,
          description: `AccountChannel not found for channelId ${channelId}`,
        };
      }

      if (!accountChannel.accessToken) {
        return {
          ok: false,
          description: `AccountChannel ${channelId} missing accessToken`,
        };
      }

      const pageId =
        accountChannel.channel?.providerId || task.metadata?.providerId;
      if (!pageId) {
        return {
          ok: false,
          description: `Cannot determine pageId (providerId) for channelId ${channelId}`,
        };
      }

      const psid = task.metadata?.psid;
      if (!psid) {
        return {
          ok: false,
          description: "Task metadata missing psid",
        };
      }

      // 7. Gọi Facebook Conversion API với dữ liệu đã đủ
      const value = Number(order.totalAmount ?? 0);
      const fbResult = await this.sendConversionPurchaseUseCase.execute(
        accountChannel.accessToken,
        pageId,
        psid,
        value,
      );

      // 8. Nếu thành công, cập nhật conversion metadata cho order
      if (fbResult.ok) {
        order.conversionMetadata = {
          conversion: true,
          date: new Date().toISOString(),
        };
        await this.orderRepository.save(order);

        return {
          ok: true,
          result: fbResult.result,
          metadata: fbResult.metadata,
        };
      } else {
        return {
          ok: false,
          description: fbResult.error || "Failed to send conversion to Facebook",
          error: fbResult.error,
          metadata: fbResult.metadata,
        };
      }
    } catch (error: any) {
      this.logger.error(
        `Failed to process conversion order for orderId ${orderId}: ${error.message}`,
        error.stack,
      );

      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
          orderId,
        },
      };
    }
  }
}
