import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";

/**
 * Global Exception Filter
 * Xử lý tất cả exceptions và format response thống nhất
 * 
 * Response format:
 * {
 *   success: false,
 *   statusCode: number,
 *   message: string,
 *   errorCode?: string,
 *   details?: any,
 *   timestamp: string,
 *   path: string,
 * }
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // Xác định status code và response body
    let statusCode: number;
    let errorResponse: any;

    if (exception instanceof HttpException) {
      // HttpException (bao gồm custom exceptions)
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === "object") {
        errorResponse = exceptionResponse;
      } else {
        errorResponse = {
          success: false,
          statusCode,
          message: exceptionResponse,
          timestamp: new Date().toISOString(),
        };
      }
    } else if (exception instanceof Error) {
      // Unhandled errors
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      errorResponse = {
        success: false,
        statusCode,
        message: "Internal server error",
        errorCode: "INTERNAL_SERVER_ERROR",
        timestamp: new Date().toISOString(),
      };

      // Log chi tiết error để debug
      this.logger.error(
        `Unhandled error: ${exception.message}`,
        exception.stack,
      );
    } else {
      // Unknown error type
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      errorResponse = {
        success: false,
        statusCode,
        message: "An unexpected error occurred",
        errorCode: "UNKNOWN_ERROR",
        timestamp: new Date().toISOString(),
      };

      this.logger.error("Unknown error type", exception);
    }

    // Thêm path vào response
    errorResponse.path = request.url;

    // Đảm bảo có field success
    if (!("success" in errorResponse)) {
      errorResponse.success = false;
    }

    // Log lỗi (trừ 404 và validation errors để tránh spam log)
    if (statusCode >= 500 || (statusCode >= 400 && statusCode !== 404)) {
      this.logger.warn(
        `${request.method} ${request.url} - ${statusCode} - ${errorResponse.message}`,
      );
    }

    response.status(statusCode).json(errorResponse);
  }
}

