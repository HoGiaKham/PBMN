import { HttpException, HttpStatus } from "@nestjs/common";

/**
 * Base custom exception
 * Cung cấp structure chuẩn cho error response
 */
export class BaseException extends HttpException {
  constructor(
    message: string,
    statusCode: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly errorCode?: string,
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

