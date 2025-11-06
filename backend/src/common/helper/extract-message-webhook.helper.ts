import { NormalizedAttachment } from "src/domains/facebook-domain/facebook-messages/types/normalized-attachment.type";

/**
 * Trích xuất dữ liệu message từ webhook payload:
 * 1. Lấy thông tin cơ bản: senderId, recipientId, text, mid, timestamp
 * 2. Chuyển đổi timestamp thành Date object
 * 3. Xác định PSID (user) và PageID dựa trên direction
 */
export function extractMessageData(
  msg: any,
  direction: "inbound" | "outbound",
): {
  text: string;
  mid: string;
  date: Date;
  psid: string;
  pageId: string;
  referral?: any;
} {
  // Trích xuất thông tin cơ bản từ message payload
  const senderId = msg.sender?.id;
  const recipientId = msg.recipient?.id;
  const text = msg.message?.text;
  const mid = msg.message?.mid;
  const timestamp = msg.timestamp;
  // Chuyển đổi timestamp thành Date object để lưu vào database
  const date = new Date(timestamp);

  // Xác định PSID (Page Scoped ID của user) và PageID dựa trên hướng message
  const psid = direction === "inbound" ? senderId : recipientId;
  const pageId = direction === "inbound" ? recipientId : senderId;

  return { text, mid, date, psid, pageId, referral: msg.message?.referral };
}

/**
 * Trích xuất tên user từ dữ liệu Facebook conversation:
 * 1. Lấy danh sách participants và senders từ Facebook conversation data
 * 2. Tìm user participant theo PSID hoặc participant khác pageId
 * 3. Trả về tên user từ participant hoặc sender tìm được
 */
export function extractUserNameFromFacebookConversation(
  fbConv: any,
  psid: string,
  pageId: string,
): string | undefined {
  // Lấy danh sách participants và senders từ Facebook conversation data
  const participants = fbConv.participants?.data || [];
  const senders = fbConv.senders?.data || [];

  // Tìm user participant theo PSID hoặc participant khác pageId (không phải page)
  const userParticipant =
    participants.find((p: any) => p.id === psid) ||
    participants.find((p: any) => p.id !== pageId);

  // Trả về tên user từ participant tìm được, hoặc từ sender, hoặc undefined
  return (
    userParticipant?.name ||
    senders.find((s: any) => s.id === psid)?.name ||
    undefined
  );
}

/**
 * Chuẩn hóa attachments từ Facebook API format → Internal format
 * Facebook trả về attachments với structure khác nhau tùy loại:
 * - Image: image_data
 * - Video: video_data
 * - File/Audio: file_url
 * - Template: generic_template, button_template, etc
 * → Chuẩn hóa về 1 format thống nhất
 */
export function normalizeFacebookAttachments(
  raw: any,
): { data: NormalizedAttachment[] } | undefined {
  if (!raw) return undefined;

  if (!Array.isArray(raw.data)) {
    return { data: [] };
  }

  const normalized = raw.data.map((att: any): NormalizedAttachment => {
    const id = att.id;
    const size = att.size ?? null;
    const mimeType = att.mime_type ?? null;
    const name = att.name ?? null;

    // 📋 Template: có generic_template hoặc các loại template khác
    if (att.generic_template) {
      return {
        id,
        type: "template",
        size: null,
        url: null,
        mimeType: null,
        name: "Generic Template",
        templateData: {
          type: "generic",
          ...att.generic_template,
        },
      };
    }

    // 📋 Button template
    if (att.button_template) {
      return {
        id,
        type: "template",
        size: null,
        url: null,
        mimeType: null,
        name: "Button Template",
        templateData: {
          type: "button",
          ...att.button_template,
        },
      };
    }

    // 🖼 Image: có image_data
    if (att.image_data) {
      return {
        id,
        type: "image",
        size,
        url: att.image_data.url || null,
        previewUrl: att.image_data.preview_url || null,
        mimeType,
        name,
      };
    }

    // 🎥 Video: có video_data
    if (att.video_data) {
      return {
        id,
        type: "video",
        size,
        url: att.video_data.url || null,
        previewUrl: att.video_data.preview_url || null,
        mimeType,
        name,
      };
    }

    // 📄 File / 🎧 Audio: có file_url
    if (att.file_url) {
      const isAudio = mimeType?.startsWith("audio/");
      return {
        id,
        type: isAudio ? "audio" : "file",
        size,
        url: att.file_url,
        mimeType,
        name,
      };
    }

    // Fallback: không có data cụ thể
    return {
      id,
      type: "file",
      size,
      url: null,
      mimeType,
      name,
    };
  });

  return { data: normalized };
}

/**
 * Normalize sticker attachment:
 * 1. Khởi tạo attachments structure nếu chưa có
 * 2. Thêm sticker vào danh sách attachments với format chuẩn
 * 3. Trả về attachments đã được normalize
 */
export function normalizeStickerAttachment(
  sticker: any,
  messageId: string,
  existingAttachments: any,
): any {
  // Khởi tạo attachments structure nếu chưa có
  if (!existingAttachments) {
    existingAttachments = { data: [] };
  }

  // Thêm sticker vào danh sách attachments với format chuẩn
  existingAttachments.data.push({
    id: `sticker_${messageId}`, // Tạo ID duy nhất cho sticker
    type: "sticker", // Đánh dấu loại attachment là sticker
    size: null, // Sticker không có size
    url: typeof sticker === "string" ? sticker : sticker.url, // URL của sticker
    mimeType: "image/png", // Mime type mặc định cho sticker
    name: null, // Sticker không có tên file
  });

  return existingAttachments;
}

/**
 * Extract phone numbers from message text
 * Supports Vietnamese phone number formats
 */
export function extractPhoneNumbers(text: string): string[] {
  if (!text) return [];

  const phonePatterns = [
    /(\+84|84)[0-9]{9,10}/g, // +84xxxxxxxxx or 84xxxxxxxxx
    /0[0-9]{9,10}/g, // 0xxxxxxxxx
    /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
    /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
  ];

  const phoneNumbers = new Set<string>();

  phonePatterns.forEach((pattern) => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach((phone) => {
        // Normalize phone number (remove spaces, ensure +84 format)
        const normalized = phone.replace(/\s/g, "");
        if (normalized.startsWith("84") && !normalized.startsWith("+84")) {
          phoneNumbers.add("+" + normalized);
        } else if (normalized.startsWith("0")) {
          phoneNumbers.add("+84" + normalized.substring(1));
        } else {
          phoneNumbers.add(normalized);
        }
      });
    }
  });

  return Array.from(phoneNumbers);
}
