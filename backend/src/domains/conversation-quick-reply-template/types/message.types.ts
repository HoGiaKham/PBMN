/**
 * Cấu trúc message trong template
 */
export interface TemplateMessage {
  text: string; // Nội dung tin nhắn
  attachments?: TemplateAttachment[]; // Attachments của message này
  delay?: number; // Delay trước khi gửi message tiếp theo (milliseconds)
}

/**
 * Cấu trúc attachment
 */
export interface TemplateAttachment {
  type: 'image' | 'file' | 'video' | 'audio' | 'document';
  url: string; // URL của file
  name?: string; // Tên file
  size?: number; // Kích thước file (bytes)
  mimeType?: string; // MIME type
}

/**
 * Cấu trúc JSON messages trong database
 * Ví dụ: [{"text": "Xin chào!", "attachments": []}, {"text": "Bạn cần hỗ trợ gì?", "delay": 1000}]
 */
export type TemplateMessages = TemplateMessage[];
