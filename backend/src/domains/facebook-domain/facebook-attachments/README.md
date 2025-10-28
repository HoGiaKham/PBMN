# Facebook Attachments Module

Module quản lý upload attachments lên Facebook Message Attachments API và lưu metadata vào database.

## Overview

Module này tách biệt logic upload attachments ra khỏi `facebook-messages` để dễ quản lý và tái sử dụng.

### Key Features

- ✅ **Upload to Facebook** - Upload files lên Facebook Message Attachments API
- ✅ **Reusable Attachments** - Set `is_reusable=true` để có thể gửi lại attachment nhiều lần
- ✅ **Database Persistence** - Lưu metadata vào bảng `upload_file` với destination="facebook-attachment"
- ✅ **Type Detection** - Tự động detect type (image/video/audio/file) từ mimetype
- ✅ **Multi-file Support** - Upload nhiều files cùng lúc qua controller
- ✅ **Error Handling** - Facebook-specific error handling

## Structure

```
facebook-attachments/
├── facebook-attachments.service.ts   # Core logic upload + DB
├── facebook-attachments.controller.ts # HTTP endpoint
├── facebook-attachments.module.ts    # Module definition
└── README.md                          # This file
```

## API Endpoints

### POST `/facebook/attachments/message-attachments`

Upload multiple files lên Facebook và lưu metadata vào DB.

**Request:**
```bash
POST /facebook/attachments/message-attachments
Content-Type: multipart/form-data

Body:
- files: File[] (max 10 files)
- pageId: string (Facebook Page ID)
- accessToken: string (Page Access Token)
```

**Response:**
```json
{
  "success": true,
  "count": 2,
  "attachments": [
    {
      "id": "facebook-attachment-id-1",
      "type": "image",
      "name": "banner.jpg",
      "mimeType": "image/jpeg",
      "size": 102400
    },
    {
      "id": "facebook-attachment-id-2",
      "type": "file",
      "name": "document.pdf",
      "mimeType": "application/pdf",
      "size": 204800
    }
  ]
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:3000/facebook/attachments/message-attachments \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "files=@banner.jpg" \
  -F "files=@document.pdf" \
  -F "pageId=123456789" \
  -F "accessToken=PAGE_ACCESS_TOKEN"
```

### GET `/facebook/attachments?id={attachmentId}`

Lấy file binary (stream) từ MinIO theo attachment ID.

**Query Parameters:**
- `id`: string - Attachment ID (có thể là DB ID hoặc Facebook attachment_id)

**Response:**
- Binary file stream (image/video/audio/file)
- Headers: `Content-Type`, `Content-Disposition`, `Content-Length`

**cURL Example:**
```bash
curl -X GET "http://localhost:3000/facebook/attachments?id=123" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output downloaded-file.jpg
```

**Notes:**
- ⚠️ Facebook attachments (bucket="facebook") **CANNOT** be streamed vì Facebook không cho phép download lại
- ✅ System files (uploaded to MinIO) có thể stream
- File sẽ được stream trực tiếp, không qua JSON

### GET `/facebook/attachments/metadata?ids=id1,id2,id3`

Lấy metadata của nhiều attachments cùng lúc.

**Query Parameters:**
- `ids`: string - Comma-separated attachment IDs

**Response:**
```json
{
  "count": 2,
  "attachments": [
    {
      "id": 1,
      "bucket": "uploads",
      "filename": "banner.jpg",
      "mimeType": "image/jpeg",
      "size": 102400,
      "relativePath": "1/2025/01/01/banner.jpg",
      "userId": 5,
      "extension": "jpg",
      "destination": "system-upload",
      "createdAt": "2025-01-01T00:00:00.000Z",
      "updatedAt": "2025-01-01T00:00:00.000Z"
    }
  ]
}
```

**cURL Example:**
```bash
curl -X GET "http://localhost:3000/facebook/attachments/metadata?ids=1,2,3" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Service Usage

### Direct Usage

```typescript
import { FacebookAttachmentsService } from './facebook-attachments/facebook-attachments.service';

@Injectable()
export class YourService {
  constructor(
    private readonly facebookAttachmentsService: FacebookAttachmentsService,
  ) {}

  async uploadFile(file: Express.Multer.File, pageId: string, accessToken: string) {
    const result = await this.facebookAttachmentsService.uploadAttachmentToFacebook(
      file,
      pageId,
      accessToken,
      userId, // optional
    );

    console.log('Facebook Attachment ID:', result.id);
    console.log('Type:', result.type);
    console.log('Name:', result.name);
    // Use result.id to send message via Facebook API
  }
}
```

### Via FacebookMessageService (Backward Compatibility)

```typescript
import { FacebookMessageService } from './facebook-messages/facebook-message.service';

@Injectable()
export class YourService {
  constructor(
    private readonly facebookMessageService: FacebookMessageService,
  ) {}

  async uploadFile(file: Express.Multer.File, pageId: string, accessToken: string) {
    // This delegates to FacebookAttachmentsService internally
    const result = await this.facebookMessageService.uploadAttachmentToFacebook(
      file,
      pageId,
      accessToken,
      userId,
    );

    console.log('Facebook Attachment ID:', result.id);
  }
}
```

## Database Schema

Attachments metadata được lưu vào bảng `upload_file`:

```sql
CREATE TABLE upload_file (
  id INT PRIMARY KEY AUTO_INCREMENT,
  bucket VARCHAR(255),           -- "facebook" for Facebook attachments
  filename VARCHAR(255),          -- Original filename
  originalName VARCHAR(255),      -- Original filename
  mimeType VARCHAR(255),          -- File MIME type
  size INT,                       -- File size in bytes
  relativePath VARCHAR(500),      -- "facebook/attachments/{attachment_id}"
  userId INT NULL,                -- User who uploaded (nullable)
  extension VARCHAR(50),          -- File extension
  destination VARCHAR(255),       -- "facebook-attachment"
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

### Example Row

```sql
INSERT INTO upload_file VALUES (
  1,
  'facebook',
  'banner.jpg',
  'banner.jpg',
  'image/jpeg',
  102400,
  'facebook/attachments/1234567890',
  5,
  'jpg',
  'facebook-attachment',
  NOW(),
  NOW()
);
```

## Flow Diagram

```
Client Request
    ↓
Controller (POST /facebook/message-attachments)
    ↓
Service.uploadAttachmentToFacebook()
    ↓
    ├─→ 1. Detect type from mimetype
    ├─→ 2. Prepare FormData
    ├─→ 3. Upload to Facebook API
    │      POST /{pageId}/message_attachments
    │      Response: { attachment_id: "..." }
    ├─→ 4. Save to DB (UploadFile)
    │      - bucket: "facebook"
    │      - destination: "facebook-attachment"
    │      - relativePath: "facebook/attachments/{attachment_id}"
    └─→ 5. Return metadata
         { id, type, name, mimeType, size }
```

## Facebook API Reference

### Endpoint

```
POST https://graph.facebook.com/v21.0/{pageId}/message_attachments
```

### Request Format

```json
{
  "message": {
    "attachment": {
      "type": "image|video|audio|file",
      "payload": {
        "is_reusable": true
      }
    }
  },
  "filedata": <binary>
}
```

### Response

```json
{
  "attachment_id": "1234567890"
}
```

### Attachment Types

- `image` - Images (JPEG, PNG, GIF, etc.)
- `video` - Videos (MP4, MOV, etc.)
- `audio` - Audio files (MP3, WAV, etc.)
- `file` - Documents (PDF, DOC, XLS, etc.)

### Reusable Attachments

Setting `is_reusable: true` allows the attachment to be sent multiple times using just the `attachment_id`, without re-uploading.

**Benefits:**
- ✅ Faster message sending
- ✅ Reduced bandwidth
- ✅ Consistent attachments across messages

## Error Handling

### FacebookAttachmentUploadFailedException

Thrown when Facebook API returns an error during upload.

**Common Errors:**
- Invalid access token
- File too large (25MB limit for most types)
- Unsupported file type
- Rate limiting

**Example:**
```typescript
try {
  await service.uploadAttachmentToFacebook(file, pageId, accessToken);
} catch (error) {
  if (error instanceof FacebookAttachmentUploadFailedException) {
    console.error('Facebook Error:', error.message);
    console.error('File:', error.filename);
    console.error('FB Error Details:', error.facebookError);
  }
}
```

## Integration with Other Modules

### facebook-messages

`FacebookMessageModule` imports `FacebookAttachmentsModule` để sử dụng service.

```typescript
@Module({
  imports: [FacebookAttachmentsModule],
  // ...
})
export class FacebookMessageModule {}
```

### quick-reply-templates

Template messages có thể lưu attachment IDs và reuse chúng khi gửi messages.

**Flow:**
1. Upload file → Get attachment_id
2. Save attachment_id trong template message
3. Khi gửi template → Use attachment_id trực tiếp

## Best Practices

### 1. Upload Once, Use Many Times

```typescript
// Good: Upload once
const attachment = await service.uploadAttachmentToFacebook(file, pageId, token);
const attachmentId = attachment.id;

// Use multiple times
await sendMessage(psid1, { attachment: { type: 'image', payload: { attachment_id: attachmentId } } });
await sendMessage(psid2, { attachment: { type: 'image', payload: { attachment_id: attachmentId } } });
```

### 2. Type Detection

Service tự động detect type từ mimetype. Không cần manually specify.

```typescript
// Automatic type detection
const file = { mimetype: 'image/jpeg', ... };
const result = await service.uploadAttachmentToFacebook(file, pageId, token);
console.log(result.type); // "image"
```

### 3. Database Cleanup

Facebook attachments không có URL (chỉ có attachment_id). Periodically clean up old records nếu cần:

```sql
DELETE FROM upload_file 
WHERE destination = 'facebook-attachment' 
  AND createdAt < DATE_SUB(NOW(), INTERVAL 90 DAY);
```

### 4. Access Token Management

Always use **Page Access Token**, not User Access Token.

```typescript
// Good
const pageToken = channel.providerAccessToken;
await service.uploadAttachmentToFacebook(file, pageId, pageToken);

// Bad - Will fail
const userToken = user.facebookAccessToken;
await service.uploadAttachmentToFacebook(file, pageId, userToken);
```

## Testing

### Unit Test Example

```typescript
describe('FacebookAttachmentsService', () => {
  it('should upload attachment to Facebook', async () => {
    const file: Express.Multer.File = {
      buffer: Buffer.from('test'),
      originalname: 'test.jpg',
      mimetype: 'image/jpeg',
      size: 1024,
    };

    const result = await service.uploadAttachmentToFacebook(
      file,
      'pageId',
      'token',
      1,
    );

    expect(result.id).toBeDefined();
    expect(result.type).toBe('image');
    expect(result.name).toBe('test.jpg');
  });
});
```

### Integration Test with Postman

1. Get Page Access Token from Facebook
2. Upload file via Postman:
   ```
   POST http://localhost:3000/facebook/message-attachments
   Body: form-data
     - files: [file]
     - pageId: YOUR_PAGE_ID
     - accessToken: YOUR_PAGE_TOKEN
   ```
3. Check DB for saved record
4. Use returned attachment_id to send message

## Troubleshooting

### "Failed to upload attachment"

**Causes:**
- Invalid access token
- File too large
- Unsupported file type

**Solution:**
- Verify page access token is valid
- Check file size (< 25MB)
- Check file type is supported

### "Upload session expired"

This module doesn't use upload sessions. If you see this error, it's from `UploadService`, not this module.

### Database insertion failed

Service will still return attachment_id even if DB save fails. The upload to Facebook succeeded, only metadata persistence failed.

**Solution:**
- Check database connection
- Verify `upload_file` table schema
- Check user permissions

## Future Enhancements

- [ ] Batch upload optimization
- [ ] Attachment preview/download via stored metadata
- [ ] Attachment expiry tracking (Facebook attachments có thể expire)
- [ ] Analytics: Track attachment usage across messages
- [ ] Support for attachment URL storage (if Facebook provides)

## Related Documentation

- [Facebook Messenger Platform - Attachment Upload API](https://developers.facebook.com/docs/messenger-platform/reference/attachment-upload-api)
- [Quick Reply Templates - Attachment Integration](../quick-reply-template/README.md)
- [Upload Service](../../upload/README.md)

