export interface FacebookSummary {
  summary: {
    total_count: number
  }
}

export type FacebookReactions = FacebookSummary

export type FacebookComments = FacebookSummary

export interface FacebookShares {
  count: number
}

export interface FacebookPagePost {
  id: string
  message?: string
  created_time?: string
  is_published?: boolean
  status_type?: string
  permalink_url?: string
  full_picture?: string
  attachments?: any
  promotion_status?: string
  is_instagram_eligible?: boolean
  is_eligible_for_promotion?: boolean
  reactions?: FacebookReactions
  comments?: FacebookComments
  shares?: FacebookShares
}
