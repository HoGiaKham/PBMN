import { HttpService } from '@nestjs/axios'
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { FACEBOOK_AD_ACCOUNTS_ENDPOINT, FACEBOOK_AD_ACCOUNTS_FIELDS, FACEBOOK_CONVERSATION_FIELDS, FACEBOOK_DEFAULT_LIMIT, FACEBOOK_GRAPH_API_URL, FACEBOOK_PAGES_ENDPOINT, FACEBOOK_PAGES_FIELDS } from 'src/common/constants/facebook.constants'
import { HttpResult } from 'src/common/dto/http-result.dto'
import { Repository } from 'typeorm'
import { AccountsService } from '../accounts/accounts.service'
import { ChannelsService } from '../channels/channels.service'
import { CreateOrUpdateChannelDto } from '../channels/dto/create-or-update-channel.dto'
import { ChannelProviderEnum } from '../channels/types/channel-provider.type'
import { NotificationGateway } from './../../interfaces/websocket/gateways/notification.gateway'
import { ConnectFacebookPageDto } from './dto/connect-page.dto' 
import { FacebookPage } from './types/facebook-page.type'
import { FacebookResponse } from './types/paging-response.type'
import { Channel } from '../channels/entities/channel.entity'
import { AccountChannel } from '../accounts/entities/account-channel.entity'
import { FacebookAdAccount } from './types/facebook-ad-account.type'
import { Cache, CACHE_MANAGER } from '@nestjs/cache-manager'
import { FacebookConversation } from '../facebook-conversations/types/facebook-conversation.type'
import { FacebookConversationEntity } from '../facebook-conversations/entities/facebook-conversation.entity'

@Injectable()
export class FacebookService {
  constructor(
    private readonly http: HttpService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly accountService: AccountsService,
    private readonly channelService: ChannelsService,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(FacebookConversationEntity)
    private readonly facebookConversationRepo: Repository<FacebookConversationEntity>,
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
      })

      const { data: longLivedData } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/oauth/access_token`, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: process.env.FACEBOOK_CLIENT_ID,
          client_secret: process.env.FACEBOOK_CLIENT_SECRET,
          fb_exchange_token: data.access_token,
        },
      })

      // Đây là những việc phải đẩy vào task scheduler
      const expiresAt = new Date(Date.now() + 59 * 24 * 60 * 60 * 1000) // 59 ngày

      const accessToken = longLivedData.access_token
      const profile = await this.getFacebookProfile(accessToken)

      const account = await this.accountService.createOrUpdate({
        userId,
        provider: ChannelProviderEnum.FACEBOOK,
        accessToken,
        providerAccountId: profile.id,
        providerAccountName: profile.name,
        providerAccountEmail: profile.email,
        providerAccountAvatarUrl: profile.picture?.data?.url,
        expiresAt,
      })

      const { data: pages } = await this.http.axiosRef.get<FacebookResponse<FacebookPage>>(`${FACEBOOK_GRAPH_API_URL}/me/accounts`, {
        params: {
          access_token: accessToken,
          fields: 'id,name,access_token,category,is_owned,picture',
        },
      })

      const channels = this.mapFacebookPagesToChannels(userId, account.id, pages.data)
      await this.channelService.createOrUpdateMany(channels)
      //End

      return { success: true, message: 'Connected account ' }
    } catch (error) {
      return { success: true, message: error.message }
    }
  }

  async getPages(accessToken: string): Promise<FacebookResponse<FacebookPage>> {
    try {
      const cacheKey = `facebook:pages:${accessToken}`;
      const cached = await this.cacheManager.get<FacebookResponse<FacebookPage>>(cacheKey);

      if (cached) {
        return cached;
      }

      const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookPage>>(FACEBOOK_PAGES_ENDPOINT, {
        params: {
          access_token: accessToken,
          fields: FACEBOOK_PAGES_FIELDS,
        },
      })

      await this.cacheManager.set(cacheKey, data, 300000);

      return data
    } catch (error) {
      const fbError = error?.response?.data?.error
      if (fbError) {
        console.error('Facebook API Error:', {
          message: fbError.message,
          type: fbError.type,
          code: fbError.code,
          fbtrace_id: fbError.fbtrace_id,
        })
        throw new InternalServerErrorException(fbError.message)
      } else {
        // Log fallback nếu không phải lỗi từ Facebook
        console.error('Unknown error:', error.message)
        throw new InternalServerErrorException()
      }
    }
  }

  async getAdAccounts(accessToken: string): Promise<FacebookResponse<FacebookAdAccount>> {
    try {
      const cacheKey = `facebook:adaccounts:${accessToken}`;
      const cached = await this.cacheManager.get<FacebookResponse<FacebookAdAccount>>(cacheKey);

      if (cached) {
        return cached;
      }

      const { data } = await this.http.axiosRef.get<FacebookResponse<FacebookAdAccount>>(FACEBOOK_AD_ACCOUNTS_ENDPOINT, {
        params: {
          access_token: accessToken,
          fields: FACEBOOK_AD_ACCOUNTS_FIELDS,
          limit: FACEBOOK_DEFAULT_LIMIT
        },
      })

      await this.cacheManager.set(cacheKey, data, 300000);

      return data
    } catch (error) {
      const fbError = error?.response?.data?.error
      if (fbError) {
        console.error('Facebook API Error:', fbError.message)
      } else {
        console.error('Unknown Error:', error.message)
      }

      throw new InternalServerErrorException('Facebook API request failed')
    }
  }

  async connectPages(userId: number, pages: ConnectFacebookPageDto[]): Promise<HttpResult> {
    for (const page of pages) {
      // 1. Tìm channel đã tồn tại theo providerId
      let channel = await this.channelRepo.findOne({
        where: {
          providerId: page.id,
          provider: ChannelProviderEnum.FACEBOOK,
        },
      })

      // 2. Nếu chưa có thì tạo mới channel
      if (!channel) {
        channel = this.channelRepo.create({
          accountId: page.accountId,
          providerId: page.id,
          providerName: page.name,
          providerCategory: page.category,
          providerPicture: page.pictureUrl,
          provider: ChannelProviderEnum.FACEBOOK,
        })

        channel = await this.channelRepo.save(channel)
      }

      // 3. Kiểm tra accountChannel
      const existingAccountChannel = await this.accountChannelRepo.findOne({
        where: {
          userId,
          accountId: page.accountId,
          channelId: channel.id,
        },
      })

      if (existingAccountChannel) {
        // 4. Nếu tồn tại → cập nhật isActive = true + token mới (nếu cần)
        existingAccountChannel.isActive = true
        existingAccountChannel.accessToken = page.accessToken

        await this.accountChannelRepo.save(existingAccountChannel)
      } else {
        // 5. Nếu chưa có → tạo mới
        await this.accountChannelRepo.insert({
          userId,
          accountId: page.accountId,
          channelId: channel.id,
          accessToken: page.accessToken,
          isActive: true,
        })
      }

      // Xử lý cuộc hội thoại
      const fbConversations = await this.fetchAllFacebookConversations(page.accessToken, page.id)
      console.log(`Fetched ${fbConversations?.length} conversations from page ${page.id}`)

      if (!channel) {
        console.warn(`Không tìm thấy channel cho pageId ${page.id}`)
        continue
      }

      for (const fbConv of fbConversations) {
        // 🔄 Mapping dữ liệu từ Facebook -> dạng lưu vào DB
        const conversationId = fbConv.id
        const snippet = fbConv.snippet
        const unreadCount = fbConv.unread_count || 0
        const lastMessageAt = fbConv.updated_time ? new Date(fbConv.updated_time) : undefined

        // 🎯 Xác định người dùng chính (thường là user gửi tin nhắn)
        const psid = fbConv.participants?.data?.[0]?.id ?? null
        const userName = fbConv.participants?.data?.[0]?.name ?? null

        if (!psid) {
          console.warn(`Không tìm thấy PSID trong conversation ${conversationId}`)
          continue
        }

        // Kiểm tra tồn tại
        const existing = await this.facebookConversationRepo.findOne({
          where: {
            conversationId,
            channelId: channel.id,
          },
        })

        if (existing) {
          await this.facebookConversationRepo.update(
            { id: existing.id },
            {
              snippet,
              unreadCount,
              lastMessageAt,
              userName,
            },
          )
        } else {
          await this.facebookConversationRepo.insert({
            conversationId,
            psid,
            userName,
            snippet,
            unreadCount,
            lastMessageAt,
            channelId: channel.id,
          })
        }
      }
    }

    return { success: true, message: 'Pages connected and conversations synced.' }
  }


  private async fetchAllFacebookConversations(pageAccessToken: string, pageId: string): Promise<FacebookConversation[]> {
    const baseUrl = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`

    let nextUrl: string | null = baseUrl
    const allConversations: FacebookConversation[] = []

    let params: Record<string, any> = {
      fields: FACEBOOK_CONVERSATION_FIELDS,
      limit: FACEBOOK_DEFAULT_LIMIT,
      access_token: pageAccessToken,
    }

    while (nextUrl) {
      try {
        const response = await this.http.axiosRef.get<FacebookResponse<FacebookConversation>>(nextUrl, {
          params,
        })

        const data = response.data
        allConversations.push(...data.data)

        if (data.paging?.next) {
          const url = new URL(data.paging.next)
          nextUrl = `${url.origin}${url.pathname}`
          params = Object.fromEntries(url.searchParams.entries())
        } else {
          nextUrl = null
        }
      } catch (error) {
        console.error(`Lỗi khi gọi Facebook API conversations (pageId: ${pageId}):`, error?.response?.data || error.message)
        break
      }
    }

    return allConversations
  }

  private async getFacebookProfile(token: string) {
    const { data } = await this.http.axiosRef.get(`${FACEBOOK_GRAPH_API_URL}/me`, {
      params: {
        access_token: token,
        fields: 'id,name,email,picture',
      },
    })
    return data
  }

  private mapFacebookPagesToChannels(userId: number, accountId: number, pages: FacebookPage[]): CreateOrUpdateChannelDto[] {
    return pages.map((page) => ({
      userId,
      accountId,
      providerId: page.id,
      providerName: page.name,
      providerCategory: page.category,
      providerPicture: page?.picture?.data?.url,
      accessToken: page.access_token,
      provider: ChannelProviderEnum.FACEBOOK,
    }))
  }
}
