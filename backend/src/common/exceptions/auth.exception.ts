import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Unauthorized Exception - Không có quyền truy cập
 */
export class UnauthorizedException extends BaseException {
  constructor(message: string = "Không có quyền truy cập", details?: any) {
    super(
      message,
      HttpStatus.UNAUTHORIZED,
      ErrorCodes.AUTH_PERMISSION_DENIED,
      details,
    );
  }
}

/**
 * Permission Denied Exception - Không có quyền thực hiện action cụ thể
 */
export class PermissionDeniedException extends BaseException {
  constructor(action: string, resource?: string) {
    super(
      `Bạn không có quyền ${action}${resource ? ` ${resource}` : ""}`,
      HttpStatus.FORBIDDEN,
      ErrorCodes.AUTH_PERMISSION_DENIED,
      { action, resource },
    );
  }
}

/**
 * Invalid Credentials Exception
 */
export class InvalidCredentialsException extends BaseException {
  constructor(message: string = "Thông tin đăng nhập không chính xác") {
    super(
      message,
      HttpStatus.UNAUTHORIZED,
      ErrorCodes.AUTH_INVALID_CREDENTIALS,
    );
  }
}

/**
 * Token Expired Exception
 */
export class TokenExpiredException extends BaseException {
  constructor(message: string = "Token đã hết hạn") {
    super(
      message,
      HttpStatus.UNAUTHORIZED,
      ErrorCodes.AUTH_TOKEN_EXPIRED,
    );
  }
}

