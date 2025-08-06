import { NotificationGateway } from './../../interfaces/websocket/gateways/notification.gateway';
import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { AccountsService } from '../accounts/accounts.service';
import { ChannelsService } from '../channels/channels.service';
import { CreateOrUpdateChannelDto } from '../channels/dto/create-or-update-channel.dto';
import { ChannelProviderEnum } from '../channels/types/channel-provider.type';
import { ConnectFacebookPageDto } from './dto/connect-facebook-page.dto';
import { FacebookConversation } from './types/facebook-conversation.type';
import { FacebookPagedResponse } from './types/paging-response.type';
import { FACEBOOK_CONVERSATION_FIELDS, FACEBOOK_DEFAULT_LIMIT, FACEBOOK_GRAPH_API_URL } from 'src/common/constants/facebook.constants';
import { HttpResult } from 'src/common/dto/http-result.dto';


@Injectable()
export class FacebookService {
  constructor(
    private readonly http: HttpService,
    private readonly accountService: AccountsService,
    private readonly channelService: ChannelsService,
    private readonly notificationGateway: NotificationGateway,
  ) { }

  async connectAccount(userId: number, code: string): Promise<HttpResult> {
    try {
      const { data } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/oauth/access_token`, {
        params: {
          client_id: process.env.FACEBOOK_CLIENT_ID,
          redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
          client_secret: process.env.FACEBOOK_CLIENT_SECRET,
          code,
        },
      });

      const { data: longLivedData } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/oauth/access_token`, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: process.env.FACEBOOK_CLIENT_ID,
          client_secret: process.env.FACEBOOK_CLIENT_SECRET,
          fb_exchange_token: data.access_token,
        },
      });

      // Đây là những việc phải đẩy vào task scheduler
      const expiresAt = new Date(Date.now() + 59 * 24 * 60 * 60 * 1000); // 59 ngày

      const accessToken = longLivedData.access_token;
      const profile = await this.getFacebookProfile(accessToken);

      await this.accountService.createOrUpdate({
        userId,
        provider: 'facebook',
        accessToken,
        providerAccountId: profile.id,
        providerAccountName: profile.name,
        providerAccountEmail: profile.email,
        providerAccountAvatarUrl: profile.picture?.data?.url,
        expiresAt,
      });

      const { data: pages } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/me/accounts`, {
        params: {
          access_token: accessToken,
          fields: 'id,name,access_token,category,is_owned,picture',
        },
      });

      const channels = this.mapFacebookPagesToChannels(userId, pages);
      await this.channelService.createOrUpdateMany(channels);
      //End

      return { success: true, message: '' }
    } catch (error) {
      return { success: true, message: error.message }
    }
  }

  async getPages(token: string) {
    const { data } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/me/accounts`, {
      params: {
        access_token: token,
        fields: 'id,name,access_token,category,is_owned,picture',
      },
    });

    return data;
  }

  async connectPages(userId: number, pages: ConnectFacebookPageDto[]): Promise<void> {
    const channels = this.mapFacebookPagesToChannels(userId, pages);
    await this.channelService.createOrUpdateMany(channels);

    for (const page of pages) {
      const conversations = await this.fetchAllFacebookConversations(page.accessToken, page.id);
      console.log(conversations?.length);

      // TODO: lưu vào DB nếu cần
    }
  }

  private async fetchAllFacebookConversations(pageAccessToken: string, pageId: string): Promise<FacebookConversation[]> {
    const baseUrl = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

    let nextUrl: string | null = baseUrl;
    const allConversations: FacebookConversation[] = [];

    let params: Record<string, any> = {
      fields: FACEBOOK_CONVERSATION_FIELDS,
      limit: FACEBOOK_DEFAULT_LIMIT,
      access_token: pageAccessToken,
    };

    while (nextUrl) {
      try {
        const response = await this.http.axiosRef.get<FacebookPagedResponse<FacebookConversation>>(nextUrl, {
          params,
        });

        const data = response.data;
        allConversations.push(...data.data);

        if (data.paging?.next) {
          const url = new URL(data.paging.next);
          nextUrl = `${url.origin}${url.pathname}`;
          params = Object.fromEntries(url.searchParams.entries());
        } else {
          nextUrl = null;
        }
      } catch (error) {
        console.error(`❌ Lỗi khi gọi Facebook API conversations (pageId: ${pageId}):`, error?.response?.data || error.message);
        break;
      }
    }

    return allConversations;
  }

  private async getFacebookProfile(token: string) {
    const { data } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/me`, {
      params: {
        access_token: token,
        fields: 'id,name,email,picture',
      },
    });
    return data;
  }

  private mapFacebookPagesToChannels(
    userId: number,
    pages: ConnectFacebookPageDto[],
  ): CreateOrUpdateChannelDto[] {
    return pages.map((page) => ({
      userId,
      providerId: page.id,
      providerName: page.name,
      providerCategory: page.category,
      providerPicture: page.pictureUrl,
      accessToken: page.accessToken,
      provider: ChannelProviderEnum.FACEBOOK,
      accountId: page.accountId,
    }));
  }

}
