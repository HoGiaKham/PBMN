import { HttpStatus } from "@nestjs/common";
import { BaseException } from "./base.exception";

/**
 * Business Logic Exception
 * Sử dụng cho các lỗi liên quan đến business rules
 */
export class BusinessException extends BaseException {
  constructor(message: string, errorCode?: string, details?: any) {
    super(message, HttpStatus.UNPROCESSABLE_ENTITY, errorCode, details);
  }
}

/**
 * Resource Not Found Exception
 */
export class ResourceNotFoundException extends BaseException {
  constructor(resource: string, identifier?: string | number) {
    const message = identifier
      ? `${resource} with ID "${identifier}" not found`
      : `${resource} not found`;
    super(message, HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", { resource, identifier });
  }
}

/**
 * Duplicate Resource Exception
 */
export class DuplicateResourceException extends BaseException {
  constructor(resource: string, field?: string, value?: any) {
    const message = field
      ? `${resource} with ${field} "${value}" already exists`
      : `${resource} already exists`;
    super(message, HttpStatus.CONFLICT, "DUPLICATE_RESOURCE", { resource, field, value });
  }
}

/**
 * Invalid Input Exception
 */
export class InvalidInputException extends BaseException {
  constructor(message: string, field?: string, details?: any) {
    super(message, HttpStatus.BAD_REQUEST, "INVALID_INPUT", { field, ...details });
  }
}

/**
 * Permission Denied Exception
 */
export class PermissionDeniedException extends BaseException {
  constructor(action: string, resource?: string) {
    const message = resource
      ? `Permission denied: cannot ${action} ${resource}`
      : `Permission denied: ${action}`;
    super(message, HttpStatus.FORBIDDEN, "PERMISSION_DENIED", { action, resource });
  }
}

/**
 * External API Exception
 */
export class ExternalApiException extends BaseException {
  constructor(apiName: string, message: string, details?: any) {
    super(
      `External API error (${apiName}): ${message}`,
      HttpStatus.BAD_GATEWAY,
      "EXTERNAL_API_ERROR",
      { apiName, ...details },
    );
  }
}

