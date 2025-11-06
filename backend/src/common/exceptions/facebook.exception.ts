import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Base Facebook Exception
 * Tất cả Facebook-related exceptions extend từ class này
 */
abstract class BaseFacebookException extends BaseException {
  constructor(
    message: string,
    errorCode: string,
    statusCode: HttpStatus = HttpStatus.BAD_GATEWAY,
    details?: any,
  ) {
    super(message, statusCode, errorCode, {
      provider: "Facebook",
      ...details,
    });
  }
}

/**
 * Facebook API Exception - Lỗi chung từ Facebook API
 */
export class FacebookApiException extends BaseFacebookException {
  constructor(message: string, fbError?: any) {
    const errorMessage = message || fbError?.message || "Facebook API Error";
    const errorDetails = fbError
      ? {
          code: fbError.code,
          type: fbError.type,
          fbtrace_id: fbError.fbtrace_id,
          raw: fbError,
        }
      : undefined;

    super(
      errorMessage,
      ErrorCodes.FACEBOOK_API_ERROR,
      HttpStatus.BAD_GATEWAY,
      errorDetails,
    );
  }
}

/**
 * Facebook Invalid Token - Access token hết hạn hoặc không hợp lệ
 */
export class FacebookInvalidTokenException extends BaseFacebookException {
  constructor(channelId?: number, message?: string) {
    super(
      message || "Facebook access token không hợp lệ hoặc đã hết hạn",
      ErrorCodes.FACEBOOK_INVALID_TOKEN,
      HttpStatus.UNAUTHORIZED,
      { channelId },
    );
  }
}

/**
 * Facebook Permission Denied - Thiếu permission trên Facebook
 */
export class FacebookPermissionDeniedException extends BaseFacebookException {
  constructor(permission: string, pageId?: string) {
    super(
      `Trang Facebook không có quyền: ${permission}`,
      ErrorCodes.FACEBOOK_PERMISSION_DENIED,
      HttpStatus.FORBIDDEN,
      { permission, pageId },
    );
  }
}

/**
 * Facebook Rate Limit - Vượt quá giới hạn request
 */
export class FacebookRateLimitException extends BaseFacebookException {
  constructor(retryAfter?: number) {
    super(
      "Đã vượt quá giới hạn request Facebook API, vui lòng thử lại sau",
      ErrorCodes.FACEBOOK_RATE_LIMIT,
      HttpStatus.TOO_MANY_REQUESTS,
      { retryAfter },
    );
  }
}

/**
 * Facebook Message Send Failed - Không gửi được tin nhắn
 */
export class FacebookMessageSendFailedException extends BaseFacebookException {
  constructor(reason: string, psid?: string, details?: any) {
    super(
      `Không thể gửi tin nhắn Facebook: ${reason}`,
      ErrorCodes.FACEBOOK_MESSAGE_SEND_FAILED,
      HttpStatus.BAD_REQUEST,
      { psid, ...details },
    );
  }
}

/**
 * Facebook Attachment Upload Failed - Upload attachment thất bại
 */
export class FacebookAttachmentUploadFailedException extends BaseFacebookException {
  constructor(reason: string, filename?: string, details?: any) {
    super(
      `Không thể upload file lên Facebook: ${reason}`,
      ErrorCodes.FACEBOOK_ATTACHMENT_UPLOAD_FAILED,
      HttpStatus.BAD_REQUEST,
      { filename, ...details },
    );
  }
}

/**
 * Facebook Conversation Not Found - Không tìm thấy conversation trên Facebook
 */
export class FacebookConversationNotFoundException extends BaseFacebookException {
  constructor(psid: string) {
    super(
      `Không tìm thấy cuộc hội thoại với PSID: ${psid}`,
      ErrorCodes.FACEBOOK_CONVERSATION_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      { psid },
    );
  }
}

/**
 * Facebook Invalid Recipient - PSID không hợp lệ
 */
export class FacebookInvalidRecipientException extends BaseFacebookException {
  constructor(psid: string) {
    super(
      `PSID không hợp lệ hoặc người dùng đã block page: ${psid}`,
      ErrorCodes.FACEBOOK_INVALID_RECIPIENT,
      HttpStatus.BAD_REQUEST,
      { psid },
    );
  }
}

/**
 * Helper: Parse Facebook error và throw appropriate exception
 * Preserve metadata từ error object ban đầu vào exception mới
 */
export function throwFacebookException(error: any, context?: string): never {
  const fbError = error?.response?.data?.error;
  // Preserve metadata từ error object ban đầu nếu có
  const metadata = (error as any)?.metadata;

  if (!fbError) {
    const exception = new FacebookApiException(
      context || "Lỗi không xác định từ Facebook",
      error?.response?.data,
    );
    // Attach metadata vào exception nếu có
    if (metadata) {
      (exception as any).metadata = metadata;
    }
    throw exception;
  }

  // Parse Facebook error codes
  const errorCode = fbError.code;
  const errorMessage = fbError.message;

  let exception: BaseFacebookException;

  // Token errors (190, 2500)
  if (errorCode === 190 || errorCode === 2500) {
    exception = new FacebookInvalidTokenException(undefined, errorMessage);
  }
  // Permission errors (200, 10, 2018022)
  else if (errorCode === 200 || errorCode === 10 || errorCode === 2018022) {
    exception = new FacebookPermissionDeniedException(errorMessage);
  }
  // Rate limit (4, 17, 32, 613)
  else if ([4, 17, 32, 613].includes(errorCode)) {
    exception = new FacebookRateLimitException();
  }
  // Invalid recipient (100, 551)
  else if (errorCode === 100 || errorCode === 551) {
    exception = new FacebookInvalidRecipientException("unknown");
  }
  // Default: Generic Facebook API error
  else {
    exception = new FacebookApiException(errorMessage, fbError);
  }

  // Attach metadata vào exception nếu có
  if (metadata) {
    (exception as any).metadata = metadata;
  }

  throw exception;
}
