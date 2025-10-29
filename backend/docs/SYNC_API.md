# API Đồng Bộ Tags và Templates

## Tổng Quan

API cho phép đồng bộ (copy) Tags và Quick Reply Templates từ một channel nguồn sang nhiều channel đích. Được thiết kế với hiệu suất cao sử dụng bulk operations để giảm thiểu số lần truy vấn database.

## 1. API Đồng Bộ Tags

### Endpoint
```
POST /conversation-tags/sync
```

### Request Body
```typescript
{
  sourceChannelId: number;           // Channel ID nguồn
  tagIds: number[];                  // Danh sách tag IDs cần copy
  destinationChannelIds: number[];   // Danh sách channel IDs đích
  replaceExisting: boolean;          // true: update tag trùng tên, false: skip
}
```

### Response
```typescript
{
  success: boolean;
  summary: {
    sourceChannel: number;
    destinationChannels: number[];
    totalTagsProcessed: number;
    created: number;    // Số tags được tạo mới
    updated: number;    // Số tags được cập nhật
    skipped: number;    // Số tags bị skip
  };
  details: Array<{
    channelId: number;
    created: number;
    updated: number;
    skipped: number;
    tags: Array<{
      name: string;
      action: "created" | "updated" | "skipped";
    }>;
  }>;
}
```

### Logic Xử Lý

1. **Validation**:
   - Kiểm tra source tags tồn tại
   - Kiểm tra tất cả tags thuộc source channel
   - Destination channels không được chứa source channel

2. **Tối Ưu Query**:
   - Lấy tất cả tags của destination channels trong **1 query duy nhất**
   - Group tags theo channelId trong memory
   - Chuẩn bị bulk operations (create/update)

3. **Xử Lý Tags**:
   - Nếu tag đã tồn tại (cùng tên, case-insensitive):
     - `replaceExisting = true`: Update color và globalKey
     - `replaceExisting = false`: Skip tag
   - Nếu tag chưa tồn tại: Tạo mới với cùng globalKey

4. **Bulk Operations**:
   - Bulk insert tất cả tags mới cùng lúc
   - Bulk update tất cả tags cần update trong transaction

### Ví Dụ

```bash
curl -X POST http://localhost:3000/conversation-tags/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "sourceChannelId": 1,
    "tagIds": [10, 11, 12],
    "destinationChannelIds": [2, 3, 4],
    "replaceExisting": true
  }'
```

---

## 2. API Đồng Bộ Templates

### Endpoint
```
POST /quick-reply-templates/sync
```

### Request Body
```typescript
{
  sourceChannelId: number;           // Channel ID nguồn
  templateIds: string[];             // Danh sách template IDs (UUID)
  destinationChannelIds: number[];   // Danh sách channel IDs đích
  replaceExisting: boolean;          // (Reserved cho tương lai)
}
```

### Response
```typescript
{
  success: boolean;
  summary: {
    sourceChannel: number;
    destinationChannels: number[];
    totalTemplatesProcessed: number;
    created: number;        // Số templates được tạo
    topicsCreated: number;  // Số topics được tạo
  };
  details: Array<{
    channelId: number;
    created: number;
    topicsCreated: number;
    templates: Array<{
      originalId: string;
      newId: string;
      topicName?: string;
    }>;
  }>;
}
```

### Logic Xử Lý

1. **Validation**:
   - Kiểm tra source templates tồn tại (với messages)
   - Kiểm tra tất cả templates thuộc source channel
   - Destination channels không được chứa source channel

2. **Tối Ưu Query**:
   - Lấy tất cả topics của destination channels trong **1 query duy nhất**
   - Group topics theo channelId trong memory
   - Chuẩn bị bulk operations cho topics và templates

3. **Xử Lý Topics**:
   - Nếu template có topic:
     - Tìm topic cùng tên trong destination channel
     - Nếu không có: Tạo topic mới với cùng tên và màu
     - Gắn template vào topic tương ứng

4. **Xử Lý Templates**:
   - Luôn tạo template mới (không merge)
   - Copy tất cả messages của template
   - Copy attachments metadata

5. **Bulk Operations**:
   - Tạo tất cả topics cần thiết trước
   - Tạo templates với topicId đã resolve
   - Bulk insert messages cho mỗi template

### Ví Dụ

```bash
curl -X POST http://localhost:3000/quick-reply-templates/sync \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "sourceChannelId": 1,
    "templateIds": ["uuid-1", "uuid-2", "uuid-3"],
    "destinationChannelIds": [2, 3, 4],
    "replaceExisting": false
  }'
```

---

## Tối Ưu Hiệu Suất

### Tags Sync
- **Trước**: N+1 queries (1 query cho mỗi destination channel + M queries cho mỗi tag)
- **Sau**: 3 queries cố định
  1. Lấy source tags (1 query)
  2. Lấy tất cả destination tags (1 query)
  3. Bulk insert/update (1-2 queries)

### Templates Sync
- **Trước**: N*M queries (N channels * M templates * operations)
- **Sau**: ~5-10 queries tùy số lượng
  1. Lấy source templates (1 query)
  2. Lấy tất cả destination topics (1 query)
  3. Bulk create topics (1 query nếu cần)
  4. Create templates (M queries - có thể tối ưu thêm)
  5. Bulk insert messages (M queries - có thể tối ưu thêm)

### Cải Tiến Tiếp Theo
- Có thể tối ưu thêm bằng cách sử dụng raw SQL queries cho bulk operations
- Implement transaction để đảm bảo atomicity
- Add retry mechanism cho failed operations

---

## Error Handling

### Common Errors

1. **BadRequestException**: 
   - Không tìm thấy tags/templates
   - Tags/templates không thuộc source channel
   - Destination channels chứa source channel

2. **ResourceNotFoundException**:
   - Source channel không tồn tại
   - Destination channel không tồn tại

3. **ConflictException**:
   - Database constraint violations (không nên xảy ra với logic hiện tại)

---

## Notes

### Global Key Strategy (Tags)
- Tags có cùng tên ở các channel khác nhau sẽ có cùng `globalKey`
- Global key được generate từ slug của tag name
- Cho phép filter conversations theo semantic meaning thay vì tag IDs

### Topic Handling (Templates)
- Topics được tạo tự động nếu chưa tồn tại
- So sánh topic theo tên (case-insensitive)
- Một topic có thể được tái sử dụng cho nhiều templates

### Messages & Attachments
- Messages được copy nguyên vẹn bao gồm text và attachments
- Attachments chỉ copy metadata (ID, type, URL)
- Không upload lại attachments (giả định attachments đã có trên Facebook)

