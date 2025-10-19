import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import { Request, Response } from "express";
import { BaseException } from "./base.exception";

/**
 * Global Exception Filter
 * Catch tất cả exceptions và convert thành HttpResult format
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode: number;
    let errorResponse: any;

    if (exception instanceof BaseException) {
      // Custom exceptions - đã có format chuẩn
      statusCode = exception.getStatus();
      errorResponse = exception.getResponse();
      
    } else if (exception instanceof HttpException) {
      // HttpException khác (NestJS built-in)
      statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === "object") {
        errorResponse = {
          success: false,
          ...exceptionResponse,
        };
      } else {
        errorResponse = {
          success: false,
          message: exceptionResponse,
          statusCode,
        };
      }
      
    } else if (exception instanceof Error) {
      // Unexpected errors
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      errorResponse = {
        success: false,
        message: "Internal server error",
        errorCode: "INTERNAL_SERVER_ERROR",
        statusCode,
      };

      this.logger.error(
        `Unhandled error: ${exception.message}`,
        exception.stack,
      );
      
    } else {
      // Unknown errors
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      errorResponse = {
        success: false,
        message: "An unexpected error occurred",
        errorCode: "UNKNOWN_ERROR",
        statusCode,
      };

      this.logger.error("Unknown error type", exception);
    }

    // Đảm bảo có timestamp
    if (!errorResponse.timestamp) {
      errorResponse.timestamp = new Date().toISOString();
    }

    // Log errors
    if (statusCode >= 500) {
      this.logger.error(
        `${request.method} ${request.url} - ${statusCode} - ${errorResponse.message}`,
      );
    } else if (statusCode >= 400 && statusCode !== 404) {
      this.logger.warn(
        `${request.method} ${request.url} - ${statusCode} - ${errorResponse.message}`,
      );
    }

    response.status(statusCode).json(errorResponse);
  }
}

