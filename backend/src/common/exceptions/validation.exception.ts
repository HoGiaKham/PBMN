import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Validation Exception
 * Sử dụng cho lỗi validation phức tạp
 */
export class ValidationException extends BaseException {
  constructor(
    message: string,
    errors?: Record<string, string[]>,
  ) {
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
      `Required field "${fieldName}" is missing`,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.REQUIRED_FIELD_MISSING,
      { field: fieldName },
    );
  }
}

