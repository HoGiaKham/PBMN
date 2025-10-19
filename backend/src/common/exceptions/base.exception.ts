import { HttpException, HttpStatus } from "@nestjs/common";

/**
 * Base Exception cho tất cả custom exceptions
 * Đảm bảo response format nhất quán
 */
export abstract class BaseException extends HttpException {
  constructor(
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly errorCode: string,
    public readonly details?: any,
  ) {
    super(
      {
        success: false,
        statusCode,
        message,
        errorCode,
        details,
        timestamp: new Date().toISOString(),
      },
      statusCode,
    );
  }
}

