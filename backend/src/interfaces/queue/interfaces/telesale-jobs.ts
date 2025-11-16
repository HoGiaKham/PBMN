/**
 * Job interface cho Telesale Queue
 */
export interface TelesaleTaskJob {
  // Thông tin từ Facebook message
  mid: string; // Message ID từ Facebook
  channelId: string; // Channel ID
  pageId: string; // Facebook Page ID
  phoneNumbers: string[]; // Danh sách tất cả số điện thoại (để merge vào phones)
  newPhoneNumbers: string[]; // Danh sách số điện thoại mới được phát hiện (để set phone)
  text: string; // Nội dung tin nhắn
  senderName?: string; // Tên người gửi
  psid?: string; // PSID của người gửi
  conversationId?: string; // Conversation ID
  metadata?: Record<string, any>; // Metadata bổ sung
}

