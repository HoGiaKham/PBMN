export interface FacebookWebhookApp {
  id: string
  name: string
  subscribedFields: string[]
}

export interface FacebookWebhookStatus {
  status: string
  message: string
  subscribedApps: FacebookWebhookApp[]
  activeConnections?: number
}
