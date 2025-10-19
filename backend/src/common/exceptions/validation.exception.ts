import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Validation Exception - Lỗi validation dữ liệu
 */
export class ValidationException extends BaseException {
  constructor(message: string, errors?: Record<string, string[]>) {
    super(
      message,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.VALIDATION_ERROR,
      { errors },
    );
  }
}

/**
 * Required Field Missing Exception
 */
export class RequiredFieldMissingException extends BaseException {
  constructor(fieldName: string) {
    super(
      `Thiếu trường bắt buộc: ${fieldName}`,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.REQUIRED_FIELD_MISSING,
      { field: fieldName },
    );
  }
}

/**
 * Invalid Input Exception
 */
export class InvalidInputException extends BaseException {
  constructor(message: string, field?: string, value?: any) {
    super(
      message,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.INVALID_INPUT,
      { field, value },
    );
  }
}

