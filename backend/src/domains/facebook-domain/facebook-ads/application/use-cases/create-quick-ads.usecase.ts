import { Injectable } from "@nestjs/common";
import { BadRequestException } from "@nestjs/common";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { CreateFacebookCampaignDto } from "src/domains/facebook-domain/facebook-campaigns/dto";
import { FacebookCampaignsService } from "src/domains/facebook-domain/facebook-campaigns/facebook-campaigns.service";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";
import { FacebookAdAccountsService } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { CreateFacebookAdsetDto } from "../../../facebook-adsets/dto";
import { FacebookAdsetsService } from "../../../facebook-adsets/facebook-adsets.service";
import { CreateAdUseCase } from "./create-ad.usecase";
import { CreateFacebookAdDto } from "../dto/create-facebook-ad.dto";
import { QuickAdsDto } from "../dto/quick-ads.dto";

/**
 * Use case: Tạo nhanh Campaign, Adset và Ad
 */
@Injectable()
export class CreateQuickAdsUseCase {
  constructor(
    private readonly fbAdAccountsService: FacebookAdAccountsService,
    private readonly fbCampaignsService: FacebookCampaignsService,
    private readonly fbAdsetsService: FacebookAdsetsService,
    private readonly createAdUseCase: CreateAdUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(userId: string, dto: QuickAdsDto): Promise<HttpResult> {
    console.dir({ dto }, { depth: null });

    const accessToken = await this.fbAdAccountsService.getAccessTokenById(
      userId,
      dto.internalAccountId,
      dto.internalAdChannelId,
    );
    if (!accessToken) {
      throw new BadRequestException("Missing Facebook access token");
    }

    try {
      const campaignPayload: CreateFacebookCampaignDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.campaign,
          id: dto.campaign.id ?? undefined,
          special_ad_categories: [],
        },
      };
      // 1. Campaign: validate → create
      await this.fbCampaignsService.createCampaign(userId, campaignPayload); // validate only

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          key: "campaign",
          status: "validated",
          content: "Validate chiến dịch thành công",
        },
      } as any);

      campaignPayload.validateOnly = false;

      const campaignResult = await this.fbCampaignsService.createCampaign(
        userId,
        campaignPayload,
      );

      const campaignId =
        "id" in campaignResult ? campaignResult.id : campaignPayload.payload.id;

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          id: campaignId,
          key: "campaign",
          status: "success",
          content: "Tạo chiến dịch thành công",
        },
      } as any);

      // 2. Adset: validate → create
      const adsetPayload: CreateFacebookAdsetDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.adset,
          id: dto.adset.id ?? undefined,
          campaign_id: campaignId,
        },
      };

      await this.fbAdsetsService.createAdset(userId, adsetPayload); // validate only

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          key: "adset",
          status: "validated",
          content: "Validate nhóm quảng cáo thành công",
        },
      } as any);

      adsetPayload.validateOnly = false;

      const adsetResult = await this.fbAdsetsService.createAdset(
        userId,
        adsetPayload,
      );

      const adsetId =
        "id" in adsetResult ? adsetResult.id : adsetPayload.payload.id;

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          id: adsetId,
          key: "adset",
          status: "success",
          content: "Tạo nhóm quảng cáo thành công",
        },
      } as any);

      // 3. Ad: validate → create
      const adPayload: CreateFacebookAdDto = {
        accountId: dto.internalAccountId,
        adChannelId: dto.internalAdChannelId,
        providerAdChannelId: dto.adAccountId,
        validateOnly: true,
        accessToken,
        payload: {
          ...dto.ad,
          id: undefined,
          adset_id: adsetId,
        },
      };

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          key: "ad",
          status: "validated",
          content: "Validate quảng cáo thành công",
        },
      } as any);

      adPayload.validateOnly = false;
      const { id: adId } = await this.createAdUseCase.execute(
        userId,
        adPayload,
      );

      this.notificationGateway.sendToUser(userId, "create-ad", {
        type: NotificationType.SUCCESS,
        meta: {
          id: adId,
          key: "ad",
          status: "success",
          content: "Tạo quảng cáo thành công",
        },
      } as any);

      return {
        success: true,
        message: "Tạo mới campaign/adset/ad thành công",
        data: { campaignId, adsetId, adId },
      };
    } catch (e) {
      try {
        handleFacebookApiError(e);
      } catch (error) {
        return {
          success: false,
          message: "Tạo quick ads thất bại",
          data: { error },
        };
      }
    }
  }
}
