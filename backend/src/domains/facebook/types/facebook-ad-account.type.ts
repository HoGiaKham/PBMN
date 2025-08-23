import { FacebookBusiness } from "src/domains/facebook/types";

export interface FacebookAdAccount {
  id: string;
  name: string;
  account_status: number;
  currency: string;
  timezone_name: string;
  amount_spent?: string;
  created_time?: string; // Ngày tạo tài khoản (ISO date string)
  disable_reason?: number; // Mã lý do khóa tài khoản (map sang label)
  spend_cap?: string; // Giới hạn chi tiêu tổng (nếu có), đơn vị giống currency
  owner?: string;
  end_advertiser?: string | null; // ID advertiser cuối nếu là tài khoản đại lý
  media_agency?: string | null; // Agency trung gian (nếu có)
  partner?: string | null; // Meta partner ID hoặc name (nếu có)
  min_daily_budget?: string; // Ngân sách tối thiểu hàng ngày (micros — cần chia 1_000_000)
  business?: FacebookBusiness;
  user_tasks?: string[]; // Quyền của user đối với tài khoản quảng cáo
  isConnected?: boolean;
  initialConnected?: boolean;
}
