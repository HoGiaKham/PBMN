import { CampaignObjective, SpecialAdCategory } from '@/features/facebook/types'
import { CampaignStatus } from '../types'

export interface CreateFacebookCampaignDto {
  /** ID tài khoản nội bộ của bạn để tra access token */
  internalAccountId?: number | null

  /** act_123 hoặc 123 */
  accountId: string

  /** Tên chiến dịch */
  name: string

  /** Objective (mục tiêu chiến dịch) */
  objective: CampaignObjective

  /** Trạng thái (mặc định là PAUSED) */
  status?: CampaignStatus

  /** Danh mục đặc biệt (có thể để trống) */
  special_ad_categories?: SpecialAdCategory[]

  /** Một số thị trường (US) yêu cầu country */
  special_ad_category_country?: string
}
