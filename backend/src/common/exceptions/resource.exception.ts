import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";
import { ErrorCodes } from "./error-codes";

/**
 * Resource Not Found Exception
 */
export class ResourceNotFoundException extends BaseException {
  constructor(resource: string, id?: string | number) {
    super(
      `${resource} ${id ? `với ID ${id}` : ""} không tồn tại`,
      HttpStatus.NOT_FOUND,
      ErrorCodes.RESOURCE_NOT_FOUND,
      { resource, id },
    );
  }
}

/**
 * Duplicate Resource Exception
 */
export class DuplicateResourceException extends BaseException {
  constructor(resource: string, field?: string, value?: any) {
    super(
      `${resource} đã tồn tại${field ? ` với ${field}` : ""}`,
      HttpStatus.CONFLICT,
      ErrorCodes.DUPLICATE_RESOURCE,
      { resource, field, value },
    );
  }
}

