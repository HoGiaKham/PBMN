# Exception Handling Examples

## Backend Usage

### 1. Sử dụng Custom Exceptions trong Service

```typescript
// Before
async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
  try {
    // ... logic
    return { success: true, messageId: fbResponse.message_id }
  } catch (error) {
    return { success: false, message: error?.response?.error?.message }
  }
}

// After
import { FacebookApiException, ResourceNotFoundException } from '@/common/exceptions/business.exception'

async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
  // Không cần try-catch nữa! Exception filter sẽ handle
  
  const channel = await this.channelsService.getById(userId, channelId)
  
  if (!channel) {
    throw new ResourceNotFoundException('Channel', channelId)
  }
  
  const accessToken = channel.accountChannels?.find(ac => ac.userId === userId)?.accessToken
  
  if (!accessToken) {
    throw new UnauthorizedException('Không tìm thấy quyền truy cập cho channel này')
  }
  
  try {
    const fbResponse = await this.sendToFacebook(psid, message, accessToken, attachments)
    // ... rest of logic
    return { messageId: fbResponse.message_id }
  } catch (error) {
    // Chỉ catch Facebook API errors
    throw new FacebookApiException(
      error?.response?.data?.error?.message || 'Không thể gửi tin nhắn',
      error?.response?.data
    )
  }
}
```

### 2. Đăng ký Global Exception Filter

```typescript
// main.ts
import { BusinessExceptionFilter } from './common/filters/business-exception.filter'

async function bootstrap() {
  const app = await NestFactory.create(AppModule)
  
  // Đăng ký global filter
  app.useGlobalFilters(new BusinessExceptionFilter())
  
  await app.listen(3000)
}
```

### 3. Response Format

Tất cả errors sẽ có format nhất quán:

```json
{
  "statusCode": 400,
  "message": "Facebook API Error: Invalid recipient",
  "errorCode": "FACEBOOK_API_ERROR",
  "details": {
    "error": {
      "message": "Invalid recipient",
      "type": "OAuthException",
      "code": 100
    }
  },
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## Frontend Usage

### 1. Sử dụng trong Service Functions

```typescript
// Before
export async function sendMessage(data: SendMessageDto) {
  try {
    const response = await httpRequest('/messages/send', {
      method: 'POST',
      body: data
    })
    return { success: true, data: response }
  } catch (error) {
    console.error(error)
    alert('Có lỗi xảy ra')
    return { success: false, error }
  }
}

// After
import { ErrorHandler } from '@/lib/server/error-handler'

export async function sendMessage(data: SendMessageDto) {
  // Option 1: Throw error - để component handle
  return await httpRequest('/messages/send', {
    method: 'POST',
    body: data
  })
  // Nếu có lỗi, httpRequest sẽ throw ApiError
  
  // Option 2: Wrap với ErrorHandler - tự động show toast
  return await ErrorHandler.wrapAsync(
    () => httpRequest('/messages/send', {
      method: 'POST',
      body: data
    }),
    {
      showToast: true,
      defaultMessage: 'Không thể gửi tin nhắn'
    }
  )
}
```

### 2. Sử dụng trong React Components

```typescript
// Option 1: Manual handling
import { ApiError } from '@/lib/server/error-handler'

function ChatComponent() {
  const handleSend = async () => {
    try {
      await sendMessage(data)
      toast.success('Gửi tin nhắn thành công')
    } catch (error) {
      const apiError = error instanceof ApiError ? error : ApiError.fromResponse(error)
      toast.error(apiError.getUserMessage())
      
      // Handle specific errors
      if (apiError.errorCode === 'UNAUTHORIZED') {
        router.push('/login')
      }
    }
  }
  
  return <button onClick={handleSend}>Send</button>
}

// Option 2: Sử dụng hook
import { useErrorHandler } from '@/lib/server/error-handler'

function ChatComponent() {
  const { wrapAsync } = useErrorHandler()
  
  const handleSend = async () => {
    const result = await wrapAsync(
      () => sendMessage(data),
      {
        showToast: true,
        onError: (error) => {
          if (error.errorCode === 'UNAUTHORIZED') {
            router.push('/login')
          }
        }
      }
    )
    
    if (result) {
      toast.success('Gửi tin nhắn thành công')
    }
  }
  
  return <button onClick={handleSend}>Send</button>
}

// Option 3: Đơn giản nhất - chỉ show toast
function ChatComponent() {
  const handleSend = async () => {
    const result = await ErrorHandler.wrapAsync(
      () => sendMessage(data),
      { showToast: true }
    )
    
    if (result) {
      toast.success('Gửi tin nhắn thành công')
    }
  }
  
  return <button onClick={handleSend}>Send</button>
}
```

### 3. Custom Error Messages

```typescript
// Thêm custom messages trong error-handler.ts
const customMessages: Record<string, string> = {
  VALIDATION_ERROR: "Dữ liệu không hợp lệ",
  RESOURCE_NOT_FOUND: "Không tìm thấy dữ liệu",
  UNAUTHORIZED: "Bạn không có quyền thực hiện thao tác này",
  FACEBOOK_API_ERROR: "Lỗi kết nối với Facebook",
  NETWORK_ERROR: "Mất kết nối mạng, vui lòng thử lại",
  // Thêm mới
  RATE_LIMIT_EXCEEDED: "Bạn đã gửi quá nhiều tin nhắn, vui lòng thử lại sau",
  ATTACHMENT_TOO_LARGE: "File đính kèm quá lớn (tối đa 25MB)",
}
```

## Best Practices

1. **Backend:**
   - Throw exceptions thay vì return error objects
   - Sử dụng custom exceptions cho từng loại lỗi
   - Không cần try-catch ở mọi nơi, chỉ catch để add context
   - Let the filter handle formatting

2. **Frontend:**
   - Sử dụng `ErrorHandler.wrapAsync()` cho các API calls đơn giản
   - Manual try-catch khi cần xử lý logic đặc biệt
   - Luôn show user-friendly messages, không show technical errors
   - Log errors cho debugging

3. **Error Codes:**
   - Định nghĩa error codes rõ ràng
   - Sử dụng error codes để handle specific cases
   - Maintain danh sách error codes trong documentation

