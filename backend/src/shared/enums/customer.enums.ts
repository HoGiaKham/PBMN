/**
 * Shared Enums for Customers
 * Dùng chung cho cả Backend và Frontend
 */

/**
 * Nguồn khách hàng (platform)
 */
export enum CustomerSource {
  FACEBOOK = 'facebook',
  ZALO = 'zalo',
  WEBSITE = 'website',
  PHONE = 'phone',
  MANUAL = 'manual',
  OTHER = 'other',
}

/**
 * Loại khách hàng
 */
export enum CustomerType {
  INDIVIDUAL = 'individual',  // Cá nhân
  BUSINESS = 'business',      // Doanh nghiệp
  RETAIL = 'retail',          // Bán lẻ
  WHOLESALE = 'wholesale',    // Bán sỉ
  VIP = 'vip',               // VIP
}

/**
 * Trạng thái khách hàng
 */
export enum CustomerStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BLOCKED = 'blocked',
}

