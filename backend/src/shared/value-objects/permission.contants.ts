export const PERMISSIONS = {
  MAIN: "main",
  LADI_PAGE_APPROVAL: "ladi_page_approval",

  // Main permissions
  MAIN_DASHBOARD: "main.dashboard",
  MAIN_NOTIFICATION: "main.notification",

  // Report permissions
  MAIN_REPORT_AD_SPEND: "main.report.ad-spend",
  MAIN_REPORT_ORDER: "main.report.order",
  MAIN_REPORT_TELESALES_TASK: "main.report.telesales-task",
  MAIN_REPORT_TELESALES_TASK_SALE: "main.report.telesales-task-sale",
  MAIN_REPORT_TELESALES_TASK_MARKETING: "main.report.telesales-task-marketing",
  MAIN_REPORT_USER_CHAT_STATISTIC: "main.report.user-chat-statistic",

  // System permissions
  ADMIN_SYSTEM: "admin.system",
  MAIN_SYSTEM_ROLE: "main.system.role",
  MAIN_SYSTEM_USER: "main.system.user",
  MAIN_SYSTEM_USER_GROUP: "main.system.user-group",

  // Automation permissions
  MAIN_AUTOMATION: "main.automation",

  // Marketing permissions
  MAIN_MARKETING_ADS_METRIC: "main.marketing.ads-metric",
  MAIN_MARKETING_PAGE_WELCOME_MESSAGE: "main.marketing.page-welcome-message",
  MAIN_MARKETING_TEMPLATE_CAMPAIGN: "main.marketing.template-campaign",
  MAIN_MARKETING_AD_CHANNELS: "main.marketing.ad-channels",
  MAIN_MARKETING_ADS_CREATOR: "main.marketing.ads-creator",

  // Media permissions
  MAIN_MEDIA: "main.media",

  // Blacklist permissions
  MAIN_BLACKLIST: "main.blacklist",

  // Account permissions
  MAIN_ACCOUNT: "main.account",

  // Telesale permissions
  MAIN_TELESALE_TASK: "main.telesale.task",
  MAIN_TELESALE_WORKFLOW: "main.telesale.workflow",
  MAIN_TELESALE_USER: "main.telesale.user",

  // Product permissions
  MAIN_PRODUCT_CATEGORY: "main.product.category",
  MAIN_PRODUCT_LIST: "main.product.list",

  // Order permissions
  MAIN_ORDER_LIST: "main.order.list",

  // Customer permissions
  MAIN_CUSTOMER_LIST: "main.customer.list",

  // Messaging permissions
  MAIN_MESSAGING_CHANNELS: "main.messaging.channels",
  MAIN_MESSAGING_CHAT: "main.messaging.chat",
  MAIN_MESSAGING_MULTI_CHAT: "main.messaging.multi-chat",

  // Admin log permissions
  ADMIN_LOG_AD_ACTION: "admin.log.ad-action",
  ADMIN_LOG_ADS_CREATOR_BATCH: "admin.log.ads-creator-batch",
  ADMIN_LOG_WORKFLOW: "admin.log.workflow",
} as const;
