# Exception Handling System

## 📁 Structure

```
common/exceptions/
├── base.exception.ts           # Base exception class
├── business.exception.ts       # Business logic exceptions
├── facebook.exception.ts       # Facebook-specific exceptions
├── validation.exception.ts     # Validation exceptions
├── error-codes.ts             # Error codes constants
├── http-exception.filter.ts   # Global exception filter
└── index.ts                   # Centralized exports
```

---

## 🎯 Usage Examples

### 1. Business Logic Exceptions

```typescript
import { ResourceNotFoundException, PermissionDeniedException } from "src/common/exceptions";

// Resource not found
throw new ResourceNotFoundException("User", userId);
// Response: { success: false, statusCode: 404, message: "User with ID \"123\" not found", ... }

// Permission denied
throw new PermissionDeniedException("delete", "comment");
// Response: { success: false, statusCode: 403, message: "Permission denied: cannot delete comment", ... }

// Duplicate resource
throw new DuplicateResourceException("Email", "email", "user@example.com");
// Response: { success: false, statusCode: 409, message: "Email with email \"user@example.com\" already exists", ... }
```

### 2. Facebook Exceptions

```typescript
import { 
  FacebookApiException, 
  FacebookInvalidTokenException,
  FacebookMessageSendFailedException 
} from "src/common/exceptions";

// API error
throw new FacebookApiException("Rate limit exceeded", { limit: 200 });

// Invalid token
throw new FacebookInvalidTokenException(channelId);

// Message send failed
throw new FacebookMessageSendFailedException("Recipient not available", { psid });
```

### 3. Validation Exceptions

```typescript
import { ValidationException, RequiredFieldMissingException } from "src/common/exceptions";

// Complex validation
throw new ValidationException("Invalid user data", {
  email: ["Invalid email format"],
  password: ["Password too weak", "Must contain numbers"],
});

// Required field
throw new RequiredFieldMissingException("accessToken");
```

### 4. Custom Exception

```typescript
import { BaseException, ErrorCodes } from "src/common/exceptions";
import { HttpStatus } from "@nestjs/common";

throw new BaseException(
  "Custom error message",
  HttpStatus.BAD_REQUEST,
  ErrorCodes.OPERATION_FAILED,
  { customField: "value" }
);
```

---

## 📊 Response Format

All exceptions return consistent JSON:

```json
{
  "success": false,
  "statusCode": 404,
  "message": "User with ID \"123\" not found",
  "errorCode": "RESOURCE_NOT_FOUND",
  "details": {
    "resource": "User",
    "identifier": "123"
  },
  "timestamp": "2025-10-10T12:34:56.789Z",
  "path": "/api/users/123"
}
```

---

## 🔧 Global Exception Filter

The `HttpExceptionFilter` automatically:
- ✅ Catches all exceptions (HttpException, Error, unknown)
- ✅ Formats response consistently
- ✅ Logs errors appropriately
- ✅ Adds request path to response
- ✅ Handles unhandled errors safely

### Register in main.ts:

```typescript
import { HttpExceptionFilter } from "./common/exceptions";

app.useGlobalFilters(new HttpExceptionFilter());
```

---

## 🎨 Error Codes

Centralized in `error-codes.ts`:

```typescript
export const ErrorCodes = {
  AUTH_INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS",
  USER_NOT_FOUND: "USER_NOT_FOUND",
  FACEBOOK_API_ERROR: "FACEBOOK_API_ERROR",
  // ... etc
}
```

**Benefits:**
- ✅ Type-safe (TypeScript autocomplete)
- ✅ Consistent across codebase
- ✅ Easy to internationalize
- ✅ Frontend can handle specific errors

---

## 🏗️ Architecture

```
Request → Controller → Service
                          ↓ Error occurs
                    Custom Exception
                          ↓
                 HttpExceptionFilter
                          ↓
              Formatted JSON Response
```

---

## ✨ Best Practices

1. **Use specific exceptions**: `ResourceNotFoundException` > generic `NotFoundException`
2. **Include context**: Pass relevant details (resource name, IDs, etc)
3. **Error codes**: Always use constants from `ErrorCodes`
4. **Logging**: Filter logs errors >= 500, warns 4xx (except 404)
5. **Security**: Don't expose sensitive data in error messages

---

## 🔐 Security Notes

- ❌ Don't expose: Stack traces, DB queries, internal paths
- ✅ Do include: Error codes, user-friendly messages, safe context
- ✅ Log full errors server-side for debugging

