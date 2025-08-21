# Facebook Business & AdAccount Relationships

## Bảng Business
- `account_ad_channel`: Quan hệ **N-N** giữa tài khoản kết nối và tài khoản quảng cáo.
- Tài khoản quảng cáo **thuộc về 1 business** → thêm cột `business_id` trong `ad_channel`.

---

## Mối quan hệ của **AdAccount**
- 1 AdAccount thuộc **1 business sở hữu**  
  → Nếu không có thì thuộc **cá nhân**.
- 1 AdAccount có thể **share cho nhiều business**.
- **Campaign** được tạo theo AdAccount.
- **AdCreative** gắn với Facebook Page  
  → Chỉ tạo được nếu business của AdAccount có quyền.

---

## Mối quan hệ của **Facebook Page**
- 1 Page thuộc **1 business sở hữu**  
  → Nếu không có business thì thuộc **cá nhân**.
- 1 Page có thể được **chia sẻ cho nhiều business**.
- 1 Page **không thể chia sẻ** cho business khác nếu **không có owner business**.
- Page **không có business** vẫn có thể chạy quảng cáo → chạy bằng **AdAccount cá nhân**.

---

## Quy trình tạo quảng cáo (simplified UI)
1. **Chọn Page** → chọn mục tiêu (**objective**).
2. **Upload video**: tự động tạo thumbnail, phụ đề, caption ngắn, tùy chọn CTA + link.
3. **Xác định đối tượng & ngân sách**.
4. **Xem trước & xuất bản** → cần có tính năng **validate trước**.

- Tạo Campaign → theo AdAccount  
- Tạo AdSet → theo AdAccount  
- Tạo AdCreative → theo Facebook Page  
- Tạo Ad → theo AdAccount  

---

## API liên quan
- `/me` → trả về list **adaccount** và **account**.
- Trong `account` có task **ADVERTISE**.
- Trong `adaccount` có `users_task ADVERTISE`.

---

## Điều kiện để 1 AdAccount chạy quảng cáo cho 1 Page
### Quan hệ tài sản
- Page và AdAccount **cùng thuộc 1 business**.  
- Page được **share vào business của AdAccount** với task **Advertise**.

### Quyền của người dùng ứng dụng
- Trên **AdAccount**: có quyền **create & manage campaigns**.  
- Trên **Page**: có quyền tương ứng để chạy quảng cáo.

---

## Vấn đề phát sinh
- Tạo **Campaign**: ✅
- Tạo **AdSet**: ✅
- Tạo **AdCreative**: ❌ (cần tạo post, nhưng khi ứng dụng ở chế độ **dev** thì không thể).
