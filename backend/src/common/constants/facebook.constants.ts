export const FACEBOOK_GRAPH_API_BASE = 'https://graph.facebook.com'

export const FACEBOOK_GRAPH_API_VERSION = 'v19.0'

export const FACEBOOK_DEFAULT_LIMIT = 50

export const FACEBOOK_GRAPH_API_URL = `${FACEBOOK_GRAPH_API_BASE}/${FACEBOOK_GRAPH_API_VERSION}`

export const FACEBOOK_MESSAGES_ENDPOINT = (conversationId: string) => `${FACEBOOK_GRAPH_API_URL}/${conversationId}/messages`

export const FACEBOOK_SEND_MESSAGE_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/messages`

export const FACEBOOK_PAGES_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/accounts`

export const FACEBOOK_AD_ACCOUNTS_ENDPOINT = `${FACEBOOK_GRAPH_API_URL}/me/adaccounts`

export const FACEBOOK_CONVERSATION_FIELDS = [
	'id',
	'snippet',
	'updated_time',
	'senders',
	'participants',
	'message_count',
	'can_reply',
	'is_subscribed',
	'link',
	'unread_count',
	'scoped_thread_key',
].join(',')

export const FACEBOOK_MESSAGE_FIELDS = [
	'id', 'message', 'from', 'to', 'attachments', 'created_time', 'tags'
].join(',')

export const FACEBOOK_PAGES_FIELDS = [
	'id', 'name', 'access_token', 'category', 'is_owned', 'picture'
].join(',')

export const FACEBOOK_AD_ACCOUNTS_FIELDS = [
	'id',
	'name',
	'account_status',
	'currency',
	'timezone_name',
	'amount_spent',
	'business',           // Thông tin doanh nghiệp sở hữu
	'created_time',       // Ngày tạo tài khoản quảng cáo
	'disable_reason',     // Lý do bị vô hiệu hóa (nếu có)
	'owner',              // Thông tin người sở hữu tài khoản (user hoặc business)
	'spend_cap',          // Giới hạn chi tiêu
	'end_advertiser',     // Advertiser cuối cùng (nếu tài khoản đại lý)
	'media_agency',       // Tên agency (nếu qua agency)
	'partner',            // Tên partner (nếu có)
	'min_daily_budget'    // Ngân sách tối thiểu hàng ngày (đơn vị: micros)
].join(',');