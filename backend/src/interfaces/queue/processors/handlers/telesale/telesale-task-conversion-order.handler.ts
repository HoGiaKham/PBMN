import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectDataSource, InjectRepository } from "@nestjs/typeorm";
import { Job } from "bullmq";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { TelesaleTaskConversionOrderJob } from "src/interfaces/queue/interfaces/telesale-jobs";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { OrderStatus } from "src/shared/enums/order.enums";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { DataSource, Repository } from "typeorm";
import { AccountChannelRole } from "src/domains/channels/types/enums/account-channel-role.enum";

@Injectable()
export class TelesaleTaskConversionOrderHandler
  implements IJobHandler<TelesaleTaskConversionOrderJob> {
  private readonly logger = new Logger(TelesaleTaskConversionOrderHandler.name);

  readonly key = JOBS.TELESALE_TASK_CONVERSION_ORDER;

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    @InjectRepository(TelesalesTaskEntity)
    private readonly taskRepository: Repository<TelesalesTaskEntity>,
    private readonly httpService: HttpService,
  ) { }

  /**
   * Handler xử lý conversion order khi order được confirm
   * Gửi conversion purchase event lên Facebook Conversion API
   */
  async handle(job: Job<TelesaleTaskConversionOrderJob>) {
    const { orderId } = job.data;

    try {
      this.logger.log(`Processing conversion order for orderId: ${orderId}`);

      const orderRepo = this.dataSource.getRepository(OrderEntity);
      const order = await orderRepo.findOne({
        where: { id: orderId },
      });

      // 1. Check order có tồn tại không
      if (!order) {
        this.logger.warn(`Order ${orderId} not found`);
        return {
          ok: false,
          description: `Order ${orderId} not found`,
        };
      }

      // 2. Check status có phải CONFIRMED không
      if (order.orderStatus !== OrderStatus.CONFIRMED) {
        this.logger.warn(`Order status is ${order.orderStatus}, not CONFIRMED for orderId: ${orderId}`);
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
        this.logger.warn(`Task has no channelId in metadata for orderId: ${orderId}`);
        return {
          ok: false,
          description: `Task has no channelId in metadata`,
        };
      }

      // 6. Lấy thông tin accountChannel để có accessToken và providerId (pageId)
      const accountChannelRepo = this.dataSource.getRepository(AccountChannel);
      const accountChannel = await accountChannelRepo
        .createQueryBuilder("ac")
        .leftJoinAndSelect("ac.channel", "channel")
        .where("ac.channelId = :channelId", { channelId })
        .andWhere("ac.isActive = :isActive", { isActive: true })
        .andWhere("ac.roles::jsonb ? :role", {
          role: AccountChannelRole.AD_OWNER,
        })
        .getOne();

      console.log(accountChannel)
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

      const pageId = accountChannel.channel?.providerId || task.metadata?.providerId;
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

      // 7. Call Facebook Conversion API với dữ liệu đã đủ
      const value = Number(order.totalAmount ?? 0);
      const fbResult = await this.callFacebookConversionAPI(
        accountChannel.accessToken,
        pageId,
        psid,
        value,
      );

      // Lưu conversion metadata khi call thành công
      order.conversionMetadata = {
        conversion: true,
        date: new Date().toISOString(),
      };
      await orderRepo.save(order);

      return {
        ok: true,
        result: fbResult.result,
        metadata: fbResult.metadata,
      };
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

  /**
   * Helper method để call Facebook Conversion API
   * Moved from facebook-conversion-purchase.handler.ts
   */
  private async callFacebookConversionAPI(
    accessToken: string,
    pageId: string,
    psid: string,
    value: number,
  ) {
    // Lấy pixelId từ dataset API
    const datasetUrl = `${FACEBOOK_GRAPH_API_URL}/me/dataset`;

    const datasetResponse = await this.httpService.axiosRef.get(datasetUrl, {
      params: {
        access_token: accessToken,
      },
      headers: {
        "Content-Type": "application/json",
      },
    });

    console.log(datasetResponse.data)

    const datasets = datasetResponse.data?.data || [];
    if (datasets.length === 0) {
      throw new Error("No dataset found in response");
    }

    const pixelId = datasets[0].id;

    // Chuẩn bị payload cho Facebook Conversion API theo format mẫu
    const payload = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          action_source: "business_messaging",
          messaging_channel: "messenger",
          user_data: {
            page_id: pageId,
            psid: psid,
          },
          custom_data: {
            currency: "VND",
            value: value,
          },
        },
      ],
      access_token: accessToken,
    };

    // Gọi Facebook Conversion API với retry 3 lần
    const url = `${FACEBOOK_GRAPH_API_URL}/${pixelId}/events`;
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second

    let lastError: any;
    let data: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.httpService.axiosRef.post(url, payload, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        data = response.data;

        return {
          ok: true,
          result: data,
          metadata: {
            eventName: "Purchase",
            eventsReceived: data.events_received || 0,
            messages: data.messages || [],
            attempts: attempt,
          },
        };
      } catch (error: any) {
        lastError = error;

        if (attempt < maxRetries) {
          this.logger.warn(
            `Facebook Conversion API call failed (attempt ${attempt}/${maxRetries}): ${error.message}. Retrying in ${retryDelay}ms...`,
          );
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        } else {
          this.logger.error(
            `Facebook Conversion API call failed after ${maxRetries} attempts: ${error.message}`,
          );
        }
      }
    }

    // Nếu tất cả retry đều fail, throw error
    throw lastError;
  }
}
