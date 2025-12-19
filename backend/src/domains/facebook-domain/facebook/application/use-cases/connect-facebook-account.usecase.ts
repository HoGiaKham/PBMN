import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { CreateOrUpdateAccountUseCase } from "src/domains/accounts/application/use-cases/create-or-update-account.usecase";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { FacebookSyncProducer } from "src/interfaces/queue/producers/facebook-sync.producer";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

@Injectable()
export class ConnectFacebookAccountUseCase {
  constructor(
    private readonly http: HttpService,
    private readonly createOrUpdateAccountUseCase: CreateOrUpdateAccountUseCase,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly facebookSyncProducer: FacebookSyncProducer,
  ) {}

  /**
   * Kết nối tài khoản Facebook với hệ thống
   *
   * @param userId - ID người dùng
   * @param code - Authorization code từ Facebook OAuth
   * @returns HttpResult
   */
  async execute(userId: string, code: string): Promise<HttpResult> {
    try {
      const { data } = await this.http.axiosRef.get(
        `${FACEBOOK_GRAPH_API_URL}/oauth/access_token`,
        {
          params: {
            client_id: process.env.FACEBOOK_CLIENT_ID,
            redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
            client_secret: process.env.FACEBOOK_CLIENT_SECRET,
            code,
          },
        },
      );

      const { data: longLivedData } = await this.http.axiosRef.get(
        `${FACEBOOK_GRAPH_API_URL}/oauth/access_token`,
        {
          params: {
            grant_type: "fb_exchange_token",
            client_id: process.env.FACEBOOK_CLIENT_ID,
            client_secret: process.env.FACEBOOK_CLIENT_SECRET,
            fb_exchange_token: data.access_token,
          },
        },
      );

      // Cập nhật profile, access token cho account
      // Table: account và account_user
      const expiresAt = new Date(Date.now() + 59 * 24 * 60 * 60 * 1000); // 59 ngày

      const accessToken = longLivedData.access_token;
      const profile = await this.getFacebookProfile(accessToken);

      const account = await this.createOrUpdateAccountUseCase.execute({
        userId,
        provider: ChannelProviderEnum.FACEBOOK,
        accessToken,
        providerAccountId: profile.id,
        providerAccountName: profile.name,
        providerAccountEmail: profile.email,
        providerAccountAvatarUrl: profile.picture?.data?.url,
        expiresAt,
      });

      await this.facebookSyncProducer.enqueueConnectAccount({
        userId,
        accountId: account.id,
        accessToken,
        expiresAt,
      });

      await this.notifyUserUseCase.execute(userId, {
        type: NotificationType.SUCCESS,
        status: NotificationStatus.SUCCESS,
        title: "Đăng nhập tài khoản Facebook thành công",
        content: `Bạn đã đăng nhập tài khoản Facebook ${profile.name} thành công.`,
      });

      return { success: true, message: "Connected account " };
    } catch (error) {
      await this.notifyUserUseCase.execute(userId, {
        type: NotificationType.ERROR,
        status: NotificationStatus.FAILED,
        title: "Đăng nhập tài khoản Facebook thất bại",
        content: `Bạn đã đăng nhập tài khoản Facebook thất bại. Hãy thử lại sau.`,
      });
      handleFacebookApiError(error);
    }
  }

  private async getFacebookProfile(token: string) {
    const { data } = await this.http.axiosRef.get(
      `${FACEBOOK_GRAPH_API_URL}/me`,
      {
        params: {
          access_token: token,
          fields: "id,name,email,picture",
        },
      },
    );
    return data;
  }
}
