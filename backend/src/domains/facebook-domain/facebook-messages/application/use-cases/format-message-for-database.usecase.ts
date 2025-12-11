import { Injectable, Logger } from "@nestjs/common";
import {
  normalizeFacebookAttachments,
  normalizeStickerAttachment,
} from "src/common/helper/extract-message-webhook.helper";
import { GetMessageFromFacebookUseCase } from "./get-message-from-facebook.usecase";

/**
 * Use case: Format dữ liệu message cho database:
 * 1. Lấy thông tin chi tiết message từ Facebook API
 * 2. Trích xuất sender name từ Facebook message
 * 3. Normalize attachments (hình ảnh, file, etc.)
 * 4. Xử lý sticker riêng biệt
 * 5. Trả về senderName và normalizedAttachments
 */
@Injectable()
export class FormatMessageForDatabaseUseCase {
  private readonly logger = new Logger(FormatMessageForDatabaseUseCase.name);

  constructor(
    private readonly getMessageFromFacebookUseCase: GetMessageFromFacebookUseCase,
  ) {}

  async execute(payload: {
    mid: string;
    psid: string;
    direction: "inbound" | "outbound";
    accessToken: string;
    referral?: any;
  }): Promise<{
    conversationId?: string;
    senderName?: string;
    conversationName?: string;
    normalizedAttachments?: any;
  }> {
    const { mid, psid, direction, accessToken } = payload;
    try {
      // Lấy thông tin chi tiết message từ Facebook API bằng message ID
      const fbMessage = await this.getMessageFromFacebookUseCase.execute(
        mid,
        accessToken,
      );

      let normalizedAttachments: any = undefined;
      // Trích xuất sender name từ Facebook message data
      const senderName = fbMessage.from?.name || undefined;
      const conversationName =
        direction === "inbound"
          ? senderName
          : fbMessage.to?.data?.find((item: any) => item.id === psid)?.name ||
            undefined;

      // Normalize attachments (hình ảnh, file, video, etc.) từ Facebook format sang format chuẩn
      if (fbMessage.attachments) {
        normalizedAttachments = normalizeFacebookAttachments(
          fbMessage.attachments,
        );
      }

      // Xử lý sticker riêng biệt vì sticker có cấu trúc khác với attachments thông thường
      if (fbMessage.sticker) {
        normalizedAttachments = normalizeStickerAttachment(
          fbMessage.sticker,
          fbMessage.id,
          normalizedAttachments,
        );
      }

      return {
        senderName,
        conversationName,
        normalizedAttachments,
        conversationId: fbMessage?.thread_id,
      };
    } catch (error) {
      // Nếu không lấy được thông tin từ Facebook API, log lỗi và throw error để execute bắt lại
      this.logger.error(
        `Failed to fetch message from Facebook: mid=${mid}, psid=${psid}, direction=${direction}`,
        error,
      );
      // Throw error để execute bắt lại và xử lý lỗi
      throw new Error(
        `Failed to format message for database: ${error.message || "Unknown error"} (mid=${mid}, psid=${psid})`,
      );
    }
  }
}

