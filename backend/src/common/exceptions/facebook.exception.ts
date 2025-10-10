import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Facebook API Exception
 * Xử lý lỗi từ Facebook Graph API
 */
export class FacebookApiException extends BaseException {
  constructor(message: string, details?: any) {
    super(
      message,
      HttpStatus.BAD_GATEWAY,
      ErrorCodes.FACEBOOK_API_ERROR,
      details,
    );
  }
}

/**
 * Facebook Invalid Token Exception
 */
export class FacebookInvalidTokenException extends BaseException {
  constructor(channelId?: number) {
    super(
      "Facebook access token is invalid or expired",
      HttpStatus.UNAUTHORIZED,
      ErrorCodes.FACEBOOK_INVALID_TOKEN,
      { channelId },
    );
  }
}

/**
 * Facebook Message Send Failed Exception
 */
export class FacebookMessageSendFailedException extends BaseException {
  constructor(reason: string, details?: any) {
    super(
      `Failed to send Facebook message: ${reason}`,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.FACEBOOK_MESSAGE_SEND_FAILED,
      details,
    );
  }
}

/**
 * Facebook Attachment Upload Failed Exception
 */
export class FacebookAttachmentUploadFailedException extends BaseException {
  constructor(reason: string, details?: any) {
    super(
      `Failed to upload attachment to Facebook: ${reason}`,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.FACEBOOK_ATTACHMENT_UPLOAD_FAILED,
      details,
    );
  }
}

