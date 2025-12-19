import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { AdActionLogService } from "./ad-action-log.service";
import {
  AdActionStatus,
  AdActionType,
  AdEntityType,
} from "./types/enums/ad-action-log.enum";
import { FacebookAd } from "../facebook/types";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { NotifyUserUseCase } from "src/domains/notifications/application/use-cases/notify-user.usecase";
import { NotifyAllUseCase } from "src/domains/notifications/application/use-cases/notify-all.usecase";
import { NotificationStatus } from "src/domains/notifications/application/enums/notification-status.enum";
import { NotificationType } from "src/domains/notifications/application/enums/notification-type.enum";

@Injectable()
export class FacebookAdPauseService {
  private readonly logger = new Logger(FacebookAdPauseService.name);

  constructor(
    private readonly http: HttpService,
    private readonly adActionLogService: AdActionLogService,
    private readonly notifyUserUseCase: NotifyUserUseCase,
    private readonly notifyAllUseCase: NotifyAllUseCase,
  ) {}

  async pauseAds(ads: FacebookAd[], adAccountId: string, accessToken: string) {
    if (!ads?.length) {
      this.logger.warn("No ads to pause");
      return;
    }

    // 1) Tạo batch log ban đầu
    const batchLog = await this.adActionLogService.createBatch({
      adAccountId,
      entityType: AdEntityType.AD,
      actionType: AdActionType.PAUSE_AD,
      description: `Tạm dừng ${ads.length} quảng cáo`,
      sourceAdIds: ads.map((a) => a.id),
      payload: { adAccountId, ads: ads.map((a) => a.id) },
    });

    const execResults: any[] = [];
    const errors: any[] = [];

    for (const ad of ads) {
      try {
        const { data } = await this.http.axiosRef.post(
          `${FACEBOOK_GRAPH_API_URL}/${ad.id}`,
          {
            status: "PAUSED",
            access_token: accessToken,
          },
          {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
            },
          },
        );

        execResults.push({ id: ad.id, status: "SUCCESS", response: data });
        this.logger.log(`[PauseAdsService] Paused ad ${ad.id} successfully`);

        await this.notifyAllUseCase.execute({
          status: NotificationStatus.SUCCESS,
          type: NotificationType.SYSTEM,
          title: "Tạm dừng quảng cáo thành công",
          content: `Quảng cáo ${ad.id} đã được tạm dừng trong tài khoản ${adAccountId}.`,
        });
      } catch (e: any) {
        const err = e?.response?.data || String(e);
        execResults.push({ id: ad.id, status: "FAILED", error: err });
        errors.push({ adId: ad.id, error: err });

        this.logger.error(`[PauseAdsService] Failed to pause ad ${ad.id}`, err);

        await this.notifyAllUseCase.execute({
          status: NotificationStatus.FAILED,
          type: NotificationType.SYSTEM,
          title: "Tạm dừng quảng cáo thất bại",
          content: `Không thể tạm dừng quảng cáo ${ad.id} trong tài khoản ${adAccountId}.`,
        });
      }
    }

    // 2) Đánh giá kết quả và kết thúc batch log
    const hasFail = execResults.some((r) => r.status === "FAILED");

    await this.adActionLogService.finishBatch(
      batchLog.id,
      hasFail ? AdActionStatus.FAILED : AdActionStatus.SUCCESS,
      execResults,
      hasFail ? { errors } : undefined,
    );

    return { success: ads.length - errors.length, failed: errors.length };
  }
}
