# 🔐 Authentication & Authorization Flow

Tài liệu này mô tả chi tiết luồng xác thực và phân quyền trong hệ thống, bao gồm cách login hoạt động, quản lý JWT token, cookies, roles, permissions và cách middleware xử lý authentication.

---

## 📋 Mục lục

1. [Tổng quan](#tổng-quan)
2. [Luồng Login](#luồng-login)
3. [JWT Token](#jwt-token)
4. [Cookies Management](#cookies-management)
5. [Roles & Permissions](#roles--permissions)
6. [Middleware Authentication](#middleware-authentication)
7. [Frontend Permission Utilities](#frontend-permission-utilities)
8. [Logout Flow](#logout-flow)

---

## 🎯 Tổng quan

Hệ thống sử dụng **JWT (JSON Web Token)** để xác thực người dùng, kết hợp với **HTTP-only cookies** để bảo mật token. JWT token chứa đầy đủ thông tin user bao gồm roles và permissions, cho phép middleware và frontend sử dụng trực tiếp mà không cần gọi API. Permissions cũng được lưu trong **localStorage** để frontend components có thể truy cập nhanh.

### Kiến trúc

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│  Frontend   │ ──────> │   Backend    │ ──────> │  Database   │
│  (Next.js)  │ <────── │  (NestJS)    │ <────── │ (PostgreSQL)│
└─────────────┘         └──────────────┘         └─────────────┘
     │                         │
     │ Cookie: auth_token      │ JWT Payload:
     │ (HttpOnly)              │ - sub, username, fullName
     │                         │ - roles, permissions
     │ localStorage:           │
     │ - user_permissions      │
     │ - user_roles            │
     └─────────────────────────┘
```

---

## 🔄 Luồng Login

### 1. User Submit Login Form

**Frontend:** `frontend/src/app/(public)/login/page.tsx`

```typescript
// User nhập username/password và submit
await login({ username, password })
```

### 2. Backend Validate Credentials

**Backend:** `backend/src/domains/auth/auth.controller.ts` → `auth.service.ts`

**Bước xử lý:**
1. Validate username/password
2. Check user is active
3. Load user với roles và permissions từ database
4. Extract và distinct permissions từ tất cả roles
5. Tạo JWT token chứa đầy đủ thông tin: `sub`, `username`, `fullName`, `roles`, `permissions`
6. Set cookie `auth_token` với JWT token

**Code:**
```typescript
// Extract roles và permissions
const roles = userWithRoles.roles.map((r) => r.name);
const allPermissions = userWithRoles.roles.flatMap((r) =>
  r.permissions.map((p) => p.action),
);
// Loại bỏ duplicate permissions
const uniquePermissions = Array.from(new Set(allPermissions));

// Backend tạo JWT token với đầy đủ thông tin
const payload = {
  sub: user.id,           // User ID
  username: user.username,
  fullName: userWithRoles.fullName,
  roles: roles,            // Array of role names
  permissions: uniquePermissions, // Array of distinct permissions
};
const access_token = jwtService.sign(payload);

// Set cookie với expiration time từ env
res.cookie("auth_token", access_token, {
  httpOnly: true,      // Không thể truy cập từ JavaScript
  secure: false,       // true nếu dùng HTTPS
  sameSite: "lax",    // Bảo vệ CSRF
  path: "/",
  maxAge: expiresInMs, // Từ JWT_EXPIRES_IN_MS env variable
});
```

### 3. Frontend Receive Response

**Response từ backend:**
```json
{
  "message": "Login successfully",
  "expiresInMs": 604800000  // 7 days (default)
}
```

### 4. Frontend Fetch User Profile

**Frontend:** Sau khi login thành công, gọi `/auth/me` để lấy thông tin user:

```typescript
const res = await getProfile() // GET /auth/me
// Response:
{
  id: "user-id",
  username: "admin",
  fullName: "Admin User",
  roles: ["Admin", "Manager"],
  permissions: ["main.order.create", "main.order.read", ...] // Đã distinct
}
```

### 5. Frontend Store Data

**Lưu trữ:**
- **Permissions** → localStorage `user_permissions` (cho frontend components sử dụng)
- **Roles** → localStorage `user_roles` (cho frontend components sử dụng)
- **User info** → Zustand store (cho state management)
- **Roles & Permissions** → Đã có trong JWT token, middleware decode trực tiếp

**Code:**
```typescript
// Lưu permissions và roles vào localStorage để frontend components truy cập nhanh
// Roles và permissions cũng có trong JWT token, nhưng localStorage nhanh hơn cho client-side checks
setPermissions(res.permissions)
setRoles(res.roles)
```

---

## 🎫 JWT Token

### Cấu trúc Token

**Payload:**
```json
{
  "sub": "user-id",           // User ID
  "username": "admin",        // Username
  "fullName": "Admin User",   // Full name
  "roles": ["Admin", "Manager"], // Array of role names
  "permissions": [             // Array of distinct permissions
    "main.order.create",
    "main.order.read",
    "main.order.update",
    "main.order.delete",
    ...
  ],
  "iat": 1234567890,          // Issued at
  "exp": 1235172690           // Expiration (7 days default)
}
```

**Lưu ý:** Token chứa đầy đủ roles và permissions để middleware và frontend có thể sử dụng trực tiếp. Permissions đã được distinct để tránh trùng lặp.

### Thời gian sống (Token Lifetime)

**Environment Variable:** `JWT_EXPIRES_IN_MS`

- **Default:** `604800000` ms = 7 days
- **Format:** Milliseconds
- **Cấu hình:** Trong `.env` file của backend

**Ví dụ:**
```env
JWT_EXPIRES_IN_MS=604800000  # 7 days
# hoặc
JWT_EXPIRES_IN_MS=86400000   # 1 day
```

### Token Validation

**Backend:** `backend/src/domains/auth/jwt.strategy.ts`

```typescript
// Extract token từ cookie
jwtFromRequest: ExtractJwt.fromExtractors([
  (req: Request) => req.cookies?.["auth_token"]
])

// Validate payload
async validate(payload: any) {
  if (!payload || !payload.sub) {
    throw new UnauthorizedException("Invalid token payload");
  }
  // Return full user info from JWT payload
  return { 
    id: payload.sub, 
    username: payload.username,
    fullName: payload.fullName,
    roles: payload.roles || [],
    permissions: payload.permissions || [],
  };
}
```

---

## 🍪 Cookies Management

### Cookies được sử dụng

1. **`auth_token`** (HttpOnly)
   - **Mục đích:** Chứa JWT token với đầy đủ thông tin user
   - **HttpOnly:** `true` (không thể truy cập từ JavaScript)
   - **Path:** `/`
   - **SameSite:** `lax`
   - **MaxAge:** Từ `JWT_EXPIRES_IN_MS` env variable
   - **Set bởi:** Backend trong `/auth/login`
   - **Nội dung:** JWT token chứa `sub`, `username`, `fullName`, `roles`, `permissions`

**Lưu ý:** 
- Chỉ có một cookie duy nhất là `auth_token` (HttpOnly, bảo mật)
- Roles và permissions được lưu trong **localStorage** để frontend components truy cập nhanh
- Roles và permissions cũng có trong JWT token để middleware có thể decode trực tiếp
- Không lưu roles/permissions trong cookie để tránh cookie size limit và giảm payload trong mỗi request

---

## 👥 Roles & Permissions

### Cấu trúc dữ liệu

```
User
├── Roles (Many-to-Many)
│   ├── Role 1: "Admin"
│   │   └── Permissions
│   │       ├── "main.order.create"
│   │       ├── "main.order.read"
│   │       └── ...
│   └── Role 2: "Manager"
│       └── Permissions
│           ├── "main.order.read"  // Có thể trùng với Role 1
│           └── ...
└── Permissions (Aggregated)
    └── ["main.order.create", "main.order.read", ...] // Đã distinct
```

### Lấy Permissions từ Database

**Backend:** `backend/src/domains/auth/auth.service.ts`

```typescript
async getProfile(userId: string) {
  const user = await this.usersService.findOne(userId);
  
  // Extract permissions từ tất cả roles
  const allPermissions = user.roles.flatMap((r) =>
    r.permissions.map((p) => p.action),
  );
  
  // Loại bỏ duplicate permissions
  const uniquePermissions = Array.from(new Set(allPermissions));
  
  return {
    roles: user.roles.map((r) => r.name),
    permissions: uniquePermissions, // Đã distinct
  };
}
```

**Lưu ý:** Permissions được **distinct** để tránh trùng lặp khi user có nhiều roles với permissions giống nhau.

### Lưu trữ Permissions & Roles

**Frontend Storage:**

1. **JWT Token** (trong cookie `auth_token`)
   - **Mục đích:** Chứa roles và permissions để middleware decode
   - **Truy cập:** Middleware decode JWT để lấy permissions
   - **Lợi ích:** Không cần gọi API, decode trực tiếp từ token
   - **Nội dung:** `sub`, `username`, `fullName`, `roles[]`, `permissions[]`

2. **localStorage** (`user_permissions` và `user_roles`)
   - **Mục đích:** Lưu permissions và roles cho frontend components truy cập nhanh
   - **Set khi:** Login thành công hoặc fetch profile
   - **Clear khi:** Logout hoặc nhận 401 error
   - **Lợi ích:** 
     - Components có thể check permission/role mà không cần decode JWT
     - Nhanh hơn vì không cần parse JWT mỗi lần
     - Browser không phải gửi cookie trong mỗi request (chỉ JWT token)

3. **Zustand Store** (optional)
   - User info có thể chứa permissions và roles
   - Được sync với localStorage

---

## 🛡️ Middleware Authentication

**File:** `frontend/src/middleware.ts`

### Luồng xử lý

```
Request → Middleware
    │
    ├─> Public Route? → Allow
    │
    ├─> No Token? → Redirect to /login
    │
    ├─> Verify JWT Token
    │   │
    │   ├─> Invalid? → Clear cookie → Redirect to /login
    │   │
    │   └─> Valid? → Check Permission
    │       │
     │       ├─> Get permissions từ JWT token (decode trực tiếp)
     │       │
     │       ├─> No permission in token? → Allow (backend sẽ check)
     │       │
     │       └─> Missing required permission? → Redirect to /home
    │
    └─> Allow → Next
```

### Code Flow

```typescript
export async function middleware(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  
  // 1. Check public routes
  if (isPublic(pathname)) {
    // Nếu đã có token và đang ở /login → redirect to /home
    if (pathname.startsWith("/login") && token) {
      try {
        await jwtVerify(token, secret);
        return NextResponse.redirect(new URL("/home", request.url));
      } catch {
        // Token invalid → clear và cho vào login
        res.cookies.delete("auth_token");
      }
    }
    return NextResponse.next();
  }
  
  // 2. Check token exists
  if (!token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  
  // 3. Verify token
  try {
    await jwtVerify(token, secret);
    
    // 4. Check permission if route requires it
    const requiredPermission = getRequiredPermission(pathname);
    if (requiredPermission) {
      // Get permissions directly from JWT token
      const userPermissions = getPermissionsFromToken(token);
      
      // If no permissions in token, allow access (backend will handle permission check)
      if (userPermissions.length === 0) {
        console.log(`No permissions found in token, allowing access (backend will check)`);
        return NextResponse.next();
      }
      
      // Check permission
      if (!userPermissions.includes(requiredPermission)) {
        return NextResponse.redirect(new URL("/home", request.url));
      }
    }
    
    return NextResponse.next();
  } catch (err) {
    // Token invalid → clear và redirect
    res.cookies.delete("auth_token");
    return NextResponse.redirect(new URL("/login", request.url));
  }
}
```

### Permission Checking

**Nguồn duy nhất:** JWT Token

Middleware decode JWT token trực tiếp để lấy permissions, không cần gọi API hay đọc từ cookie riêng.

**Code:** `frontend/src/lib/shared/jwt-utils.ts`

```typescript
import { getPermissionsFromToken } from "@/lib/shared/jwt-utils"

// Middleware sử dụng utility function
const userPermissions = getPermissionsFromToken(token);
```

**Utility Functions:**
- `decodeToken(token)` - Decode JWT token
- `getUserFromToken(token)` - Lấy full user info từ token
- `getPermissionsFromToken(token)` - Lấy permissions từ token
- `getRolesFromToken(token)` - Lấy roles từ token
- `isTokenExpired(token)` - Check token đã expire chưa

---

## 🎨 Frontend Permission Utilities

### JWT Utilities

**File:** `frontend/src/lib/shared/jwt-utils.ts`

Các hàm tiện ích để decode và lấy thông tin từ JWT token:

```typescript
import { 
  decodeToken, 
  getUserFromToken, 
  getPermissionsFromToken,
  getRolesFromToken,
  isTokenExpired 
} from "@/lib/shared/jwt-utils"

// Lấy full user info từ token (không cần gọi API)
const user = getUserFromToken(token)
// Returns: { id, username, fullName, roles, permissions }

// Lấy permissions từ token
const permissions = getPermissionsFromToken(token)

// Lấy roles từ token
const roles = getRolesFromToken(token)

// Check token expired
if (isTokenExpired(token)) {
  // Handle expired token
}
```

### Storage Functions

**File:** `frontend/src/lib/shared/permissions-storage.ts`

**Permissions:**
```typescript
// Lưu permissions vào localStorage
setPermissions(permissions: string[])

// Đọc permissions từ localStorage
getPermissions(): string[]

// Xóa permissions từ localStorage
clearPermissions()

// Kiểm tra permission
hasPermission(permission: string): boolean
hasAnyPermission(permissions: string[]): boolean
hasAllPermissions(permissions: string[]): boolean
hasPermissionPrefix(prefix: string): boolean
getPermissionsByPrefix(prefix: string): string[]
```

**Roles:**
```typescript
// Lưu roles vào localStorage
setRoles(roles: string[])

// Đọc roles từ localStorage
getRoles(): string[]

// Xóa roles từ localStorage
clearRoles()

// Kiểm tra role
hasRole(role: string): boolean
hasAnyRole(roles: string[]): boolean
```

**Utility:**
```typescript
// Xóa cả permissions và roles (dùng khi logout)
clearAuthData()
```

### React Hook

**File:** `frontend/src/hooks/usePermissions.ts`

```typescript
import { usePermissions } from "@/hooks/usePermissions"

function MyComponent() {
  const { 
    permissions,           // Array of all permissions
    hasPermission,        // Check single permission
    hasAnyPermission,     // Check any of permissions
    hasAllPermissions,    // Check all permissions
    hasPermissionPrefix,  // Check by prefix
  } = usePermissions()
  
  return (
    <div>
      {hasPermission("main.order.create") && (
        <button>Create Order</button>
      )}
      
      <button disabled={!hasPermission("main.order.delete")}>
        Delete
      </button>
    </div>
  )
}
```

### Ví dụ sử dụng

**1. Conditional Rendering:**
```typescript
{hasPermission("main.order.create") && (
  <Button onClick={handleCreate}>Create</Button>
)}
```

**2. Disable Button:**
```typescript
<Button 
  disabled={!hasPermission("main.order.delete")}
  onClick={handleDelete}
>
  Delete
</Button>
```

**3. Check Multiple Permissions:**
```typescript
{hasAnyPermission(["main.order.update", "main.order.delete"]) && (
  <DropdownMenu>
    <MenuItem>Edit</MenuItem>
    <MenuItem>Delete</MenuItem>
  </DropdownMenu>
)}
```

**4. Check Permission Prefix:**
```typescript
{hasPermissionPrefix("main.order") && (
  <OrderSection />
)}
```

---

## 🚪 Logout Flow

### 1. User Click Logout

**Frontend:** Gọi `handleLogout()`

### 2. Backend Clear Cookie

**Backend:** `POST /auth/logout`

```typescript
res.clearCookie("auth_token", {
  httpOnly: true,
  secure: false,
  sameSite: "lax",
  path: "/",
});
```

### 3. Frontend Cleanup

**Frontend:** `frontend/src/features/auth/services/auth-service.ts`

```typescript
export async function handleLogout(redirectTo = "/login") {
  try {
    // Gọi backend logout
    await axios.post(`${API_BASE_URL}/auth/logout`);
  } catch {
    // ignore
  } finally {
    // Clear tất cả storage
    clearAuthData();            // Xóa permissions và roles từ localStorage
    localStorage.clear();       // Clear all localStorage
    sessionStorage.clear();     // Clear all sessionStorage
    document.cookie = "auth_token=; Max-Age=0; path=/;";
    
    // Redirect to login
    window.location.assign(redirectTo);
  }
}
```

### 4. Auto Cleanup on 401

Khi nhận **401 Unauthorized** (token expired/invalid):

**Frontend:** `frontend/src/lib/server/httpRequest.ts`

```typescript
catch (error: any) {
  if (error?.response?.status === 401) {
    clearAuthData();  // Clear permissions và roles
    await handleLogout("/login");
  }
}
```

---

## 📊 Tóm tắt Flow

### Login Flow

```
1. User submit login form
   ↓
2. Backend validate credentials
   ↓
3. Backend load user với roles và permissions
   ↓
4. Backend distinct permissions (loại bỏ duplicate)
   ↓
5. Backend create JWT token (sub + username + fullName + roles + permissions)
   ↓
6. Backend set cookie "auth_token" (HttpOnly) với JWT token
   ↓
7. Backend return expiresInMs
   ↓
8. Frontend call /auth/me to get profile
   ↓
9. Frontend store:
   - Permissions → localStorage "user_permissions"
   - Roles → localStorage "user_roles"
   - User info → Zustand store
   - Roles & Permissions → Đã có trong JWT token
```

### Request Flow (Protected Route)

```
1. Request đến protected route
   ↓
2. Middleware check token exists
   ↓
3. Middleware verify JWT token
   ↓
4. Middleware decode JWT để lấy permissions
   ↓
5. Middleware check required permission
   ↓
6. Allow/Deny access
```

### Logout Flow

```
1. User click logout
   ↓
2. Backend clear "auth_token" cookie
   ↓
3. Frontend clear:
   - Permissions và roles from localStorage (clearAuthData)
   - All localStorage/sessionStorage
   ↓
4. Redirect to /login
```

---

## 🔧 Environment Variables

### Backend

```env
# JWT Secret
JWT_SECRET=your-secret-key

# JWT Expiration (milliseconds)
JWT_EXPIRES_IN_MS=604800000  # 7 days

# CORS
CORS_ORIGINS=http://localhost:3000
CORS_CREDENTIALS=true
```

### Frontend

```env
# API Base URL
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
```

---

## ⚠️ Lưu ý quan trọng

1. **JWT Token Size:** JWT token chứa roles và permissions, có thể lớn nếu user có nhiều permissions. Cần monitor cookie size để đảm bảo không vượt quá 4KB
2. **Permissions Distinct:** Backend tự động distinct permissions khi user có nhiều roles để tránh trùng lặp
3. **Token Expiration:** Đồng bộ giữa JWT token và cookie thông qua `expiresInMs`
4. **Auto Cleanup:** Permissions tự động được xóa khi logout hoặc nhận 401
5. **Middleware Direct Decode:** Middleware decode JWT trực tiếp để lấy permissions, không cần gọi API
6. **Single Cookie:** Chỉ có một cookie duy nhất là `auth_token`, không cần cookie riêng cho roles

---

## 📝 Best Practices

1. **Luôn check permission ở cả frontend và backend**
2. **Sử dụng `usePermissions` hook trong components**
3. **Không hardcode permissions trong code**
4. **Test với nhiều roles và permissions khác nhau**
5. **Monitor cookie size để tránh vấn đề**

---

**Cập nhật lần cuối:** 2025-11-22

