/**
 * Centralized exports cho exception handling
 */

// Base exception
export { BaseException } from "./base.exception";

// Business exceptions
export {
  BusinessException,
  ResourceNotFoundException,
  DuplicateResourceException,
  InvalidInputException,
  PermissionDeniedException,
  ExternalApiException,
} from "./business.exception";

// Facebook exceptions
export {
  FacebookApiException,
  FacebookInvalidTokenException,
  FacebookMessageSendFailedException,
  FacebookAttachmentUploadFailedException,
} from "./facebook.exception";

// Validation exceptions
export {
  ValidationException,
  RequiredFieldMissingException,
} from "./validation.exception";

// Error codes
export { ErrorCodes, type ErrorCode } from "./error-codes";

// Exception filter
export { HttpExceptionFilter } from "./http-exception.filter";

