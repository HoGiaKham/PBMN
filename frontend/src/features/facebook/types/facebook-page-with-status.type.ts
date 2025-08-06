import { FacebookPage } from "./facebook-page.type"

export interface FacebookPageWithStatus extends FacebookPage {
	isConnected?: boolean
	tokenNeedsRefresh?: boolean
} 