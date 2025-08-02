# 🗺️ Frontend Route Map

## 1. Authentication
- `/login` – Màn hình đăng nhập 

## 2. User Management (Quản lý người dùng nội bộ)
- `/users` – Danh sách người dùng
- `/users/new` – Tạo người dùng mới (chỉ dành cho Admin)
- `/users/[id]` – Xem/Sửa thông tin người dùng

## 3. Role Management (Quản lý vai trò và phân quyền)
- `/roles` – Danh sách vai trò
- `/roles/new` – Tạo vai trò mới
- `/roles/[id]` – Sửa quyền của vai trò

## 4. Account Integration (Kết nối tài khoản người dùng bên ngoài)
- `/connected-accounts` – Danh sách tài khoản đã kết nối (Facebook, Zalo, Gmail…)
- `/connected-accounts/new` – Thêm kết nối tài khoản mới
- `/connected-accounts/:id` – Chi tiết tài khoản đã kết nối
