/**
 * Centralized exports for exception handling
 */

// Base
export { BaseException } from "./base.exception";

// Resource exceptions
export {
  ResourceNotFoundException,
  DuplicateResourceException,
} from "./resource.exception";

// Authorization exceptions
export {
  UnauthorizedException,
  PermissionDeniedException,
  InvalidCredentialsException,
  TokenExpiredException,
} from "./auth.exception";

// Validation exceptions
export {
  ValidationException,
  RequiredFieldMissingException,
  InvalidInputException,
} from "./validation.exception";

// Facebook exceptions
export {
  FacebookApiException,
  FacebookInvalidTokenException,
  FacebookPermissionDeniedException,
  FacebookRateLimitException,
  FacebookMessageSendFailedException,
  FacebookAttachmentUploadFailedException,
  FacebookConversationNotFoundException,
  FacebookInvalidRecipientException,
  throwFacebookException,
} from "./facebook.exception";

// Error codes
export { ErrorCodes, type ErrorCode } from "./error-codes";

// Exception filter
export { HttpExceptionFilter } from "./http-exception.filter";

