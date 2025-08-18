import { CampaignStatus } from "../types";

export enum FbObjective {
	OUTCOME_AWARENESS = "OUTCOME_AWARENESS",
	OUTCOME_TRAFFIC = "OUTCOME_TRAFFIC",
	OUTCOME_ENGAGEMENT = "OUTCOME_ENGAGEMENT",
	OUTCOME_LEADS = "OUTCOME_LEADS",
	OUTCOME_APP_PROMOTION = "OUTCOME_APP_PROMOTION",
	OUTCOME_SALES = "OUTCOME_SALES",
}

export enum FbCampaignStatus {
	PAUSED = "PAUSED",
	ACTIVE = "ACTIVE",
}

export enum FbSpecialCategory {
	CREDIT = "CREDIT",
	EMPLOYMENT = "EMPLOYMENT",
	HOUSING = "HOUSING",
	ISSUES_ELECTIONS_POLITICS = "ISSUES_ELECTIONS_POLITICS",
}

export interface CreateFacebookCampaignDto {
	/** ID tài khoản nội bộ của bạn để tra access token */
	internalAccountId?: number | null;

	/** act_123 hoặc 123 */
	accountId: string;

	/** Tên chiến dịch */
	name: string;

	/** Objective (mục tiêu chiến dịch) */
	objective: FbObjective;

	/** Trạng thái (mặc định là PAUSED) */
	status?: CampaignStatus;

	/** Danh mục đặc biệt (có thể để trống) */
	special_ad_categories?: FbSpecialCategory[];

	/** Một số thị trường (US) yêu cầu country */
	special_ad_category_country?: string;
}
