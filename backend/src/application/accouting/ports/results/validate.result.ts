/**
 * Kết quả cập nhật vận đơn
 */
export interface ValidateResult {
  success: boolean;
  accessToken?: string;
  refreshToken?: string;
  userId?: string;
  username?: string;
  fullName?: string;
  companyId?: string;
  taxCode?: string;
  isInvoiceWithCode?: boolean;
  organizationUnitID?: string;
  expiredAt?: Date;
}
