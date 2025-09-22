import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { AccountsService } from "src/domains/accounts/accounts.service";
import { NotificationService } from "src/domains/notifications/notifications.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { NotificationType } from "src/domains/notifications/enums/notification-type.enum";
import { NotificationStatus } from "src/domains/notifications/enums/notification-status.enum";

@Injectable()
export class FacebookService {
  constructor(
    private readonly http: HttpService,
    private readonly accountService: AccountsService,
    private readonly notificationService: NotificationService,
  ) {}

  async connectAccount(userId: number, code: string): Promise<HttpResult> {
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

      await this.accountService.createOrUpdate({
        userId,
        provider: ChannelProviderEnum.FACEBOOK,
        accessToken,
        providerAccountId: profile.id,
        providerAccountName: profile.name,
        providerAccountEmail: profile.email,
        providerAccountAvatarUrl: profile.picture?.data?.url,
        expiresAt,
      });

      // Cập nhật profile và page access token trong từng page thuộc acocunt đó
      // Table: channel, account_channel

      // const { data: pages } = await this.http.axiosRef.get<FacebookResponse<FacebookPage>>(`${FACEBOOK_GRAPH_API_URL}/me/accounts`, {
      //   params: {
      //     access_token: accessToken,
      //     fields: 'id,name,access_token,category,is_owned,picture',
      //   },
      // })

      // const channels = this.mapFacebookPagesToChannels(userId, account.id, pages.data)
      // await this.channelService.createOrUpdateMany(channels)
      //End

      // Cập nhật bussiness của account
      //

      this.notificationService.notifyUser(userId, {
        type: NotificationType.SUCCESS,
        status: NotificationStatus.SUCCESS,
        title: "Đăng nhập tài khoản Facebook thành công",
        content: `Bạn đã đăng nhập tài khoản Facebook ${profile.name} thành công.`,
      });

      return { success: true, message: "Connected account " };
    } catch (error) {
      this.notificationService.notifyUser(userId, {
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
