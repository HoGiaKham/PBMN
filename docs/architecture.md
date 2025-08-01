# 🏗 Kiến trúc hệ thống

Tài liệu mô tả kiến trúc tổng thể của hệ thống CRM Omnichannel ở cấp độ high-level.

---

## 1. Tổng quan kiến trúc

Hệ thống CRM Omnichannel được xây dựng theo mô hình client-server với 4 thành phần chính:

- **Frontend**: Next.js + Tailwind CSS
- **Backend**: NestJS + JWT + TypeORM
- **Database**: MySQL
- **Cache**: Redis

---

## 2. Thành phần chính

### 🖥 Frontend – Next.js (React + Tailwind CSS)
- Giao diện người dùng SPA + SSR.
- Gọi API từ backend qua HTTPS.
- Kết nối WebSocket (nếu có tính năng realtime).

### 🔧 Backend – NestJS
- Xử lý logic nghiệp vụ chính.
- Bảo mật với JWT.
- Kết nối database (MySQL) qua TypeORM.
- Kết nối Redis để:
  - Cache dữ liệu truy vấn.
  - Quản lý session/token.
  - Thông báo realtime (sub/pub).

### 🛢 Database – MySQL
- Lưu trữ dữ liệu bền vững.
- ORM: TypeORM.
- Các bảng như users, conversations, messages, customers...

### ⚡ Cache – Redis
- Lưu cache các truy vấn thường dùng (ex: danh sách khách hàng).
- Lưu session login.
- Hỗ trợ pub/sub cho WebSocket hoặc background job sau này.

---

> Giai đoạn đầu, hệ thống có thể triển khai dưới mô hình **monolith**, tách module rõ ràng (Inbox, Customer, Settings...). Kiến trúc có thể mở rộng lên microservice nếu cần trong tương lai.
