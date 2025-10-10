# 🔐 Sensitive Data Protection System

## Tổng quan

Hệ thống bảo vệ dữ liệu nhạy cảm **2 lớp** để đảm bảo KHÔNG BAO GIỜ leak sensitive data trong API responses.

---

## 🛡️ 2 Lớp Bảo Vệ

### Lớp 1: Global Transform Interceptor (TỰ ĐỘNG)

```typescript
// main.ts - Áp dụng cho TẤT CẢ responses
app.useGlobalInterceptors(
  new TransformResponseInterceptor() // ⚠️ SECURITY: Auto loại bỏ @Exclude fields
);
```

**Cách hoạt động:**
- Tự động transform tất cả responses
- Loại bỏ fields có `@Exclude()` decorator
- Áp dụng cho TOÀN BỘ ứng dụng

### Lớp 2: Serialize Decorator (TÙY CHỌN - Kiểm soát chi tiết)

```typescript
// controller.ts - Kiểm soát chính xác output
@Serialize(UserResponseDto)
@Get()
async getUser() { ... }
```

**Cách hoạt động:**
- Chỉ trả về fields có `@Expose()` trong DTO
- Bỏ qua tất cả fields khác
- Dùng khi cần kiểm soát chặt chẽ response structure

---

## 📝 Cách Sử Dụng

### Bước 1: Đánh dấu Sensitive Fields trong Entity

```typescript
import { Exclude } from "class-transformer";

@Entity("user")
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  username: string;

  @Exclude() // ⚠️ KHÔNG BAO GIỜ trả về password
  @Column()
  password: string;

  @Exclude() // ⚠️ KHÔNG BAO GIỜ trả về accessToken
  @Column({ nullable: true })
  accessToken?: string;
}
```

✅ **KẾT QUẢ:** `password` và `accessToken` sẽ tự động bị loại bỏ khỏi TẤT CẢ responses.

### Bước 2: (Tùy chọn) Tạo Response DTO cho kiểm soát chặt chẽ

```typescript
import { Exclude, Expose } from "class-transformer";

@Exclude() // Mặc định exclude tất cả
export class UserResponseDto {
  @Expose()
  id: number;

  @Expose()
  username: string;

  @Expose()
  fullName: string;

  // password - KHÔNG expose (không có @Expose)
  // accessToken - KHÔNG expose (không có @Expose)
}
```

### Bước 3: (Tùy chọn) Áp dụng @Serialize trong Controller

```typescript
import { Serialize } from "src/common/decorators";
import { UserResponseDto } from "./dto/user-response.dto";

@Controller("users")
export class UsersController {
  @Serialize(UserResponseDto) // Chỉ trả về fields có @Expose()
  @Get(":id")
  async getUser(@Param("id") id: number) {
    return this.usersService.findById(id);
  }
}
```

---

## 🚨 Danh Sách Sensitive Fields Phổ Biến

### Authentication & Security
- ✅ `password` - User entity (**PROTECTED**)
- `passwordHash`
- `salt`
- `refreshToken`
- `resetToken`
- `apiKey`
- `apiSecret`
- `clientSecret`
- `accessToken` - ⚠️ **Có thể cần protect tùy use case**

### Internal Use Only
- ✅ `deletedAt` - User entity (**PROTECTED**)
- `internalNotes`
- `auditLogs`
- `ipAddress`
- `sessionToken`

---

## 🔍 Đã Bảo Vệ

### ✅ User Entity
```typescript
@Exclude() password: string        // KHÔNG BAO GIỜ trả về password
@Exclude() deletedAt?: Date        // Internal use only
```

---

## 🎯 Flow Hoạt Động

```
1. Controller trả về Entity
   ↓
   {
     id: 1,
     username: "admin",
     password: "$2b$10$...",    ← ⚠️ SENSITIVE
     accessToken: "abc123"     ← ⚠️ SENSITIVE
   }

2. TransformResponseInterceptor (Global)
   ↓
   instanceToPlain(entity)
   → Loại bỏ fields có @Exclude()

3. Response trả về Client
   ↓
   {
     id: 1,
     username: "admin"
   }
   ✅ Password & accessToken ĐÃ BỊ LOẠI BỎ
```

---

## 📋 Checklist Khi Thêm Entity Mới

Khi tạo entity mới, luôn tự hỏi:

1. ❓ Entity này có lưu password/token/secret không?
   → **YES**: Thêm `@Exclude()` ngay lập tức

2. ❓ Entity này có thông tin nhạy cảm nào khác không?
   → **YES**: Thêm `@Exclude()` cho các fields đó

3. ❓ Có cần kiểm soát chặt chẽ response structure không?
   → **YES**: Tạo Response DTO + dùng `@Serialize()`

4. ❓ Entity này có relation đến User/Account không?
   → **YES**: Kiểm tra nested entities cũng được protect

---

## 🛠️ Ví Dụ Thực Tế

### Before (❌ LEAKED)
```json
POST /conversation-tags
{
  "id": 1,
  "tagName": "Important",
  "createdBy": {
    "id": 1,
    "username": "admin",
    "password": "$2b$10$abc...",  ← ⚠️ LEAKED!
    "fullName": "Admin User"
  }
}
```

### After (✅ PROTECTED)
```json
POST /conversation-tags
{
  "id": 1,
  "tagName": "Important",
  "createdBy": {
    "id": 1,
    "username": "admin",
    "fullName": "Admin User"
  }
}
```

---

## 🔧 Tools & Files

### Core Files
- `common/interceptors/transform-response.interceptor.ts` - Global interceptor
- `common/interceptors/serialize.interceptor.ts` - Selective DTO serializer
- `common/decorators/serialize.decorator.ts` - @Serialize() decorator
- `main.ts` - Global interceptor registration

### Protected Entities
- `domains/users/entities/user.entity.ts`

### Example DTOs
- `domains/users/dto/user-response.dto.ts`

---

## 🚀 Best Practices

### ✅ DO
1. Luôn dùng `@Exclude()` cho sensitive fields
2. Tạo Response DTOs cho các endpoints quan trọng
3. Test response để đảm bảo không leak data
4. Document tất cả sensitive fields trong entity comments

### ❌ DON'T
1. KHÔNG bao giờ remove `TransformResponseInterceptor` global
2. KHÔNG return plain objects từ service (return entities để interceptor hoạt động)
3. KHÔNG expose password/token/secret dưới bất kỳ hình thức nào
4. KHÔNG quên kiểm tra nested relations (user.roles, channel.account...)

---

## 📚 Tài Liệu Tham Khảo

- [class-transformer Documentation](https://github.com/typestack/class-transformer)
- [NestJS Interceptors](https://docs.nestjs.com/interceptors)
- [NestJS Serialization](https://docs.nestjs.com/techniques/serialization)

