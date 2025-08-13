/**
 * ===============================
 * ENUM & TYPE MÔ TẢ FACEBOOK CAMPAIGN (FE)
 * ===============================
 * Bản sao từ BE để dùng trong Next.js.
 * Nếu dùng monorepo, nên import trực tiếp từ package @shared/types
 */


/**
 * Trạng thái campaign do người dùng set
 */
export enum CampaignStatus {
	ACTIVE = 'ACTIVE',
	PAUSED = 'PAUSED',
	DELETED = 'DELETED',
	ARCHIVED = 'ARCHIVED',
}

/**
 * Trạng thái thực tế campaign do Facebook tính toán
 */
export enum EffectiveStatus {
	ACTIVE = 'ACTIVE',
	PAUSED = 'PAUSED',
	ARCHIVED = 'ARCHIVED',
	DELETED = 'DELETED',
	IN_PROCESS = 'IN_PROCESS',
	WITH_ISSUES = 'WITH_ISSUES',
}

/**
 * Mục tiêu chiến dịch
 */
export enum CampaignObjective {
	BRAND_AWARENESS = 'BRAND_AWARENESS',
	REACH = 'REACH',
	TRAFFIC = 'TRAFFIC',
	ENGAGEMENT = 'ENGAGEMENT',
	LEAD_GENERATION = 'LEAD_GENERATION',
	MESSAGES = 'MESSAGES',
	CONVERSIONS = 'CONVERSIONS',
	APP_INSTALLS = 'APP_INSTALLS',
	VIDEO_VIEWS = 'VIDEO_VIEWS',
	CATALOG_SALES = 'CATALOG_SALES',
	STORE_TRAFFIC = 'STORE_TRAFFIC',
}

/**
 * Chiến lược đấu giá
 */
export enum BidStrategy {
	LOWEST_COST_WITHOUT_CAP = 'LOWEST_COST_WITHOUT_CAP',
	LOWEST_COST_WITH_BID_CAP = 'LOWEST_COST_WITH_BID_CAP',
	COST_CAP = 'COST_CAP',
}

/**
 * Danh mục quảng cáo đặc biệt
 */
export enum SpecialAdCategory {
	NONE = 'NONE',
	CREDIT = 'CREDIT',
	EMPLOYMENT = 'EMPLOYMENT',
	HOUSING = 'HOUSING',
	POLITICAL = 'POLITICAL',
}

/**
 * Kiểu mua quảng cáo / ngân sách
 */
export type BuyingType = 'AUCTION' | 'REACH_AND_FREQUENCY';

/**
 * Interface Campaign (FE) mapping từ Facebook API
 */
export interface FacebookCampaign {
	id: string;
	account_id?: string;
	name: string;
	objective: CampaignObjective;
	status?: CampaignStatus;
	effective_status?: EffectiveStatus;
	buying_type?: BuyingType;
	special_ad_categories?: SpecialAdCategory[];
	special_ad_category_country?: string[];
	bid_strategy?: BidStrategy | null;
	daily_budget?: string | null;
	lifetime_budget?: string | null;
	budget_remaining?: string | null;
	spend_cap?: string | null;
	start_time?: string | null;
	stop_time?: string | null;
	created_time?: string;
	updated_time?: string;
	source_campaign_id?: string | null;
}
