# Conversation Orders Module

Module quản lý đơn hàng từ các conversations (Facebook, Zalo, etc.)

## Features

- ✅ CRUD đầy đủ cho orders
- ✅ Lấy orders theo conversation ID
- ✅ Hỗ trợ nhiều trạng thái đơn hàng
- ✅ Quản lý thanh toán chi tiết
- ✅ Thông tin giao hàng và tracking
- ✅ Tự động cập nhật timestamps khi thay đổi trạng thái

## API Endpoints

### 1. Tạo đơn hàng mới
```
POST /conversation-orders
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "conversationId": "123456",
  "psid": "987654321",
  "customerName": "Nguyễn Văn A",
  "customerId": "cust_001",
  "phone": "0901234567",
  "address": "123 Đường ABC, Quận 1, TP.HCM",
  "totalAmount": 500000,
  "discount": 50000,
  "shippingFee": 30000,
  "paidAmount": 0,
  "orderStatus": "pending",
  "orderSource": "facebook",
  "paymentStatus": "unpaid",
  "paymentMethod": "cod",
  "shippingMethod": "standard",
  "estimatedDeliveryDate": "2024-12-31T00:00:00.000Z",
  "notes": "Giao hàng giờ hành chính",
  "customerNote": "Gọi trước khi giao"
}
```

**Response:**
```json
{
  "id": 1,
  "conversationId": "123456",
  "psid": "987654321",
  "customerName": "Nguyễn Văn A",
  "customerId": "cust_001",
  "phone": "0901234567",
  "address": "123 Đường ABC, Quận 1, TP.HCM",
  "orderStatus": "pending",
  "orderSource": "facebook",
  "totalAmount": 500000,
  "discount": 50000,
  "shippingFee": 30000,
  "paidAmount": 0,
  "paymentStatus": "unpaid",
  "paymentMethod": "cod",
  "shippingMethod": "standard",
  "estimatedDeliveryDate": "2024-12-31T00:00:00.000Z",
  "notes": "Giao hàng giờ hành chính",
  "customerNote": "Gọi trước khi giao",
  "createdBy": 1,
  "creator": {...},
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### 2. Lấy tất cả đơn hàng
```
GET /conversation-orders
Authorization: Bearer {token}
```

**Response:**
```json
[
  {
    "id": 1,
    "conversationId": "123456",
    "orderStatus": "pending",
    ...
  }
]
```

### 3. Lấy đơn hàng theo ID
```
GET /conversation-orders/:id
Authorization: Bearer {token}
```

**Response:**
```json
{
  "id": 1,
  "conversationId": "123456",
  "orderStatus": "pending",
  ...
}
```

### 4. Lấy tất cả đơn hàng của một conversation
```
GET /conversation-orders/conversation/:conversationId
Authorization: Bearer {token}
```

**Response:**
```json
[
  {
    "id": 1,
    "conversationId": "123456",
    "orderStatus": "pending",
    ...
  },
  {
    "id": 2,
    "conversationId": "123456",
    "orderStatus": "delivered",
    ...
  }
]
```

### 5. Cập nhật đơn hàng
```
PUT /conversation-orders/:id
Authorization: Bearer {token}
```

**Request Body:**
```json
{
  "orderStatus": "confirmed",
  "paidAmount": 250000,
  "paymentStatus": "partial",
  "trackingNumber": "TRK123456789",
  "shippingProvider": "GHN"
}
```

**Response:**
```json
{
  "id": 1,
  "orderStatus": "confirmed",
  "confirmedAt": "2024-01-02T00:00:00.000Z",
  "paidAmount": 250000,
  "paymentStatus": "partial",
  "trackingNumber": "TRK123456789",
  "shippingProvider": "GHN",
  "updatedBy": 1,
  ...
}
```

### 6. Xóa đơn hàng
```
DELETE /conversation-orders/:id
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true
}
```

## Order Status Flow

```
pending -> confirmed -> processing -> shipping -> delivered
                                    \-> cancelled
                                    \-> returned
```

### Auto-timestamps khi thay đổi status:
- `confirmed`: Tự động set `confirmedAt`
- `shipping`: Tự động set `shippedAt`
- `delivered`: Tự động set `completedAt` và `actualDeliveryDate`
- `cancelled`: Tự động set `cancelledAt`

## Enums

### Order Status
- `pending`: Đơn hàng mới tạo
- `confirmed`: Đã xác nhận
- `processing`: Đang xử lý
- `shipping`: Đang giao hàng
- `delivered`: Đã giao hàng
- `cancelled`: Đã hủy
- `returned`: Đã trả hàng

### Order Source
- `facebook`: Từ Facebook
- `zalo`: Từ Zalo
- `website`: Từ Website
- `phone`: Qua điện thoại
- `other`: Khác

### Payment Status
- `unpaid`: Chưa thanh toán
- `partial`: Thanh toán một phần
- `paid`: Đã thanh toán đủ
- `refunded`: Đã hoàn tiền

### Payment Method
- `cod`: Thanh toán khi nhận hàng (COD)
- `bank_transfer`: Chuyển khoản ngân hàng
- `momo`: Ví MoMo
- `zalopay`: Ví ZaloPay
- `credit_card`: Thẻ tín dụng
- `other`: Phương thức khác

### Shipping Method
- `standard`: Giao hàng tiêu chuẩn
- `express`: Giao hàng nhanh
- `same_day`: Giao trong ngày
- `self_pickup`: Tự đến lấy

## Entity Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | number | ✅ | Primary key |
| conversationId | string | ✅ | ID của conversation |
| psid | string | ✅ | Page-scoped ID |
| customerName | string | ✅ | Tên khách hàng |
| customerId | string | ✅ | ID khách hàng |
| phone | string | ✅ | Số điện thoại |
| address | text | ✅ | Địa chỉ giao hàng |
| orderStatus | enum | ✅ | Trạng thái đơn hàng |
| orderSource | enum | ✅ | Nguồn đơn hàng |
| sourceId | string | ❌ | ID từ nguồn bên ngoài |
| totalAmount | decimal | ✅ | Tổng tiền |
| discount | decimal | ❌ | Giảm giá |
| shippingFee | decimal | ❌ | Phí vận chuyển |
| paidAmount | decimal | ❌ | Số tiền đã trả |
| paymentStatus | enum | ✅ | Trạng thái thanh toán |
| paymentMethod | enum | ✅ | Phương thức thanh toán |
| shippingMethod | enum | ✅ | Phương thức vận chuyển |
| estimatedDeliveryDate | timestamp | ❌ | Ngày giao dự kiến |
| actualDeliveryDate | timestamp | ❌ | Ngày giao thực tế |
| trackingNumber | string | ❌ | Mã vận đơn |
| shippingProvider | string | ❌ | Đơn vị vận chuyển |
| notes | text | ❌ | Ghi chú |
| customerNote | text | ❌ | Ghi chú từ khách hàng |
| cancelReason | text | ❌ | Lý do hủy |
| confirmedAt | timestamp | ❌ | Thời gian xác nhận |
| shippedAt | timestamp | ❌ | Thời gian giao hàng |
| completedAt | timestamp | ❌ | Thời gian hoàn thành |
| cancelledAt | timestamp | ❌ | Thời gian hủy |
| createdBy | number | ✅ | Người tạo |
| updatedBy | number | ❌ | Người cập nhật |
| createdAt | timestamp | ✅ | Ngày tạo |
| updatedAt | timestamp | ✅ | Ngày cập nhật |

## Architecture

```
Controller (HTTP Layer)
    ↓
Service (Business Logic)
    ↓
Repository (Data Access)
    ↓
Entity (Database Model)
```

## Next Steps

- [ ] Thêm Order Items (chi tiết sản phẩm trong đơn hàng)
- [ ] Tích hợp với đơn vị vận chuyển (GHN, GHTK)
- [ ] Thêm WebSocket events cho realtime updates
- [ ] Thêm pagination và filtering
- [ ] Thêm validation cho business rules
- [ ] Thêm báo cáo và thống kê

