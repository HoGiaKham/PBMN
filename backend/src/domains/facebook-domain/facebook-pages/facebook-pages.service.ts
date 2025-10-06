import { HttpService } from "@nestjs/axios";
import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_PAGES_QUERY,
  TTL_DEFAULT,
} from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_PAGES_ENDPOINT,
  FACEBOOK_PAGES_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import { FacebookRequestDto } from "../facebook/dto";
import { FacebookPage } from "../facebook/types/facebook-page.type";
import { FacebookResponse } from "../facebook/types/facebook-response.type";
import { FacebookPageWithStatus } from "./dto/facebook-page-with-status.dto";

@Injectable()
export class FacebookPagesService {
  private readonly logger = new Logger(FacebookPagesService.name);

  constructor(
    private readonly producer: FacebookSyncProducer,
    private readonly cacheService: CacheService,
    private readonly http: HttpService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AccountUser)
    private readonly accountUserRepo: Repository<AccountUser>,
  ) {}

  async getPages(
    userId: number,
    dto: FacebookRequestDto,
  ): Promise<FacebookResponse<FacebookPageWithStatus>> {
    try {
      if (!dto.accessToken) throw new NotFoundException("Missing");

      const cacheKey = buildCacheKey(`${FACEBOOK_PAGES_QUERY}:${userId}`, {
        accessToken: dto.accessToken,
        after: dto.after,
      });

      const cached =
        await this.cacheService.get<FacebookResponse<FacebookPageWithStatus>>(
          cacheKey,
        );

      if (cached) return cached;

      const params: Record<string, string | number | string[] | undefined> = {
        access_token: dto.accessToken,
        fields: dto.fields ?? FACEBOOK_PAGES_FIELDS,
        limit: dto.limit ?? FACEBOOK_DEFAULT_LIMIT,
      };

      if (dto.after) params.after = dto.after;
      if (dto.before) params.before = dto.before;

      const { data } = await this.http.axiosRef.get<
        FacebookResponse<FacebookPage>
      >(FACEBOOK_PAGES_ENDPOINT, {
        params,
        headers: { "Cache-Control": "no-store" },
      });

      const pages = data?.data ?? [];
      if (pages.length === 0) {
        return { data: [], paging: data?.paging };
      }

      const pageIds = pages.map((p) => p.id);

      const qb = this.accountChannelRepo
        .createQueryBuilder("ac")
        .innerJoin(Channel, "ch", "ch.id = ac.channelId")
        .where("ac.accountId = :accountId", {
          accountId: dto.internalAccountId,
        })
        .andWhere("ch.provider = :provider", {
          provider: ChannelProviderEnum.FACEBOOK,
        })
        .andWhere("ac.userId = :userId", { userId })
        .andWhere("ch.providerId IN (:...pageIds)", { pageIds })
        .select([
          "ac.id AS accountChannelId",
          "ac.isActive AS isActive",
          "ch.webhookStatus AS webhookStatus",
          "ch.id AS channelId",
          "ch.providerId AS providerId",
        ]);

      const rows = await qb.getRawMany<{
        channelId: number;
        isActive: number;
        providerId: string;
        webhookStatus: ChannelWebhookStatusEnum;
      }>();

      const byProviderId = new Map(rows.map((r) => [r.providerId, r]));

      const annotated: FacebookPageWithStatus[] = pages.map((p) => {
        const hit = byProviderId.get(p.id);
        return {
          ...p,
          channelId: hit?.channelId,
          webhookStatus: hit?.webhookStatus,
          isConnected: hit?.isActive === 1 ? true : false,
          initialConnected: hit?.isActive === 1 ? true : false,
        };
      });

      const result = { data: annotated, paging: data?.paging };

      await this.cacheService.set(cacheKey, result, {
        ttlSeconds: TTL_DEFAULT,
        tags: [`${FACEBOOK_PAGES_QUERY}`, `${FACEBOOK_PAGES_QUERY}:${userId}`],
      });

      return result;
    } catch (error) {
      handleFacebookApiError(error);
    }
  }

  async connectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    // 1. Xóa cache pages theo user để đảm bảo dữ liệu sau khi connect được cập nhật
    await this.cacheService.deleteKeysByTag(
      `${FACEBOOK_PAGES_QUERY}:${userId}`,
    );

    // 2. Kiểm tra đầu vào
    if (!pages?.length) {
      return { success: false, message: "No pages provided" };
    }

    // 3. Lấy accessToken từ bảng account_user
    const accountUser = await this.accountUserRepo.findOne({
      where: { userId, accountId },
    });

    if (!accountUser?.accessToken) {
      return {
        success: false,
        message: "No account access token provided",
      };
    }

    // 4. Xử lý song song từng page
    const results = await Promise.all(
      pages.map(async (page) => {
        // Tìm channel theo providerId
        let channel = await this.channelRepo.findOne({
          where: {
            providerId: page.id,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        // Nếu chưa có → tạo mới channel
        if (!channel) {
          const newEntity = this.channelRepo.create({
            accountId,
            providerId: page.id,
            providerName: page.name,
            providerCategory: page.category,
            provider: ChannelProviderEnum.FACEBOOK,
          });
          channel = await this.channelRepo.save(newEntity);
        }

        // Kiểm tra accountChannel mapping
        const existingAccountChannel = await this.accountChannelRepo.findOne({
          where: {
            userId,
            accountId,
            channelId: channel.id,
          },
        });

        if (existingAccountChannel) {
          existingAccountChannel.isActive = true;
          existingAccountChannel.accessToken = page.access_token;
          existingAccountChannel.tasks = page.tasks;
          existingAccountChannel.businessId = page.business?.id;
          existingAccountChannel.businessName = page.business?.name;
          await this.accountChannelRepo.save(existingAccountChannel);
        } else {
          await this.accountChannelRepo.insert({
            userId,
            accountId,
            channelId: channel.id,
            accessToken: page.access_token,
            isActive: true,
            tasks: page.tasks,
            businessId: page.business?.id,
            businessName: page.business?.name,
          });
        }

        // Trả về channel.id để thống kê
        return channel.id;
      }),
    );

    // 5. Enqueue job xử lý background cho từng page (đồng bộ conversation, webhook...)
    await Promise.all(
      pages.map((page, i) =>
        this.producer.enqueueConnectPage({
          userId,
          accountId,
          page,
          channelId: results[i],
          accessToken: page.access_token,
        }),
      ),
    );

    return {
      success: true,
      message: "Connected pages successfully",
      data: {
        count: results.length,
        channelIds: results,
      },
    };
  }

  async disconnectPages(
    userId: number,
    accountId: number,
    pages: FacebookPageWithStatus[],
  ): Promise<HttpResult> {
    if (!pages?.length) {
      return { success: false, message: "No pages provided" };
    }

    // Xóa cache pages
    await this.cacheService.deleteKeysByTag(
      `${FACEBOOK_PAGES_QUERY}:${userId}`,
    );

    // 1️⃣ Lấy danh sách channel theo providerId (id của Facebook Page)
    const providerIds = pages.map((p) => String(p.id));
    const channels = await this.channelRepo.find({
      select: ["id", "providerId"],
      where: {
        provider: ChannelProviderEnum.FACEBOOK,
        providerId: In(providerIds),
      },
    });

    if (channels.length === 0) {
      return {
        success: true,
        message: "No matching channels to disconnect",
        data: { affected: 0 },
      };
    }

    // 2️⃣ Gỡ webhook cho từng page song song
    await Promise.all(
      pages.map(async (page) => {
        const channel = channels.find((c) => c.providerId === String(page.id));
        if (!channel) return;

        try {
          const url = `${FACEBOOK_GRAPH_API_URL}/${page.id}/subscribed_apps`;
          await this.http.axiosRef.delete(url, {
            params: {
              access_token: `${process.env.FACEBOOK_CLIENT_ID}|${process.env.FACEBOOK_CLIENT_SECRET}`, // access_token của page
            },
          });

          // ✅ Cập nhật trạng thái webhook thành INACTIVE sau khi gỡ thành công
          await this.channelRepo.update(channel.id, {
            webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
          });

          this.logger.log(
            `Unsubscribed webhook for page ${page.id} successfully`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to unsubscribe webhook for page ${page.id}: ${error.message}`,
          );

          // ❌ Đánh dấu lỗi nếu gỡ thất bại
          await this.channelRepo.update(channel.id, {
            webhookStatus: ChannelWebhookStatusEnum.ERROR,
          });
        }
      }),
    );

    // 3️⃣ Xóa mapping giữa account và channel (nếu bạn có logic này)
    const affected = await this.accountChannelRepo.delete({
      userId,
      accountId,
      channelId: In(channels.map((c) => c.id)),
    });

    return {
      success: true,
      message: "Disconnected pages and unsubscribed webhooks successfully",
      data: { affected: affected.affected },
    };
  }

  async checkWebhookStatus(
    userId: number,
    channelId: number,
  ): Promise<{ status: ChannelWebhookStatusEnum; message: string }> {
    // 1. Lấy channel theo ID
    const channel = await this.channelRepo.findOne({
      where: { id: channelId, provider: ChannelProviderEnum.FACEBOOK },
    });

    if (!channel) {
      throw new NotFoundException(`Không tìm thấy channel ID=${channelId}`);
    }

    // 2. Lấy token của người dùng cho channel đó (trong bảng account_channel)
    const accountChannel = await this.accountChannelRepo.findOne({
      where: { userId, channelId, isActive: true },
    });

    if (!accountChannel?.accessToken) {
      throw new NotFoundException(
        `Không tìm thấy access token cho channel ID=${channelId}`,
      );
    }

    const pageId = channel.providerId;
    const accessToken = accountChannel.accessToken;
    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/subscribed_apps`;

    try {
      // 3. Gọi API kiểm tra page đã subscribe chưa
      const response = await this.http.axiosRef.get(url, {
        params: { access_token: accessToken },
      });

      const subscribedApps = response.data?.data || [];
      const found = subscribedApps.some(
        (app: any) => app.subscribed_fields?.length > 0,
      );

      if (found) {
        // ✅ Đã subscribe webhook
        await this.channelRepo.update(channelId, {
          webhookStatus: ChannelWebhookStatusEnum.ACTIVE,
        });

        return {
          status: ChannelWebhookStatusEnum.ACTIVE,
          message: "Webhook đang hoạt động",
        };
      } else {
        // ❌ Không thấy app nào subscribe
        await this.channelRepo.update(channelId, {
          webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
        });

        return {
          status: ChannelWebhookStatusEnum.INACTIVE,
          message: "Webhook chưa được subscribe",
        };
      }
    } catch (error) {
      // 🛑 Lỗi API
      const errorMsg = error.response?.data?.error?.message || error.message;

      await this.channelRepo.update(channelId, {
        webhookStatus: ChannelWebhookStatusEnum.ERROR,
      });

      return {
        status: ChannelWebhookStatusEnum.ERROR,
        message: `Lỗi khi kiểm tra webhook: ${errorMsg}`,
      };
    }
  }
}
