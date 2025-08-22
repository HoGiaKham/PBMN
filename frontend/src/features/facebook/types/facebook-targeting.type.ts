
/**
 * Targeting — Nhắm mục tiêu quảng cáo
 * Bao gồm độ tuổi, giới tính, vị trí địa lý, sở thích, hành vi...
 */
export interface FacebookTargeting {
  /** Tuổi tối thiểu */
  age_min?: number;

  /** Tuổi tối đa */
  age_max?: number;

  /** Giới tính (1=male, 2=female) */
  genders?: number[];

  /** Thông tin vị trí địa lý */
  geo_locations?: {
    /** Quốc gia */
    countries?: string[];

    /** Vùng */
    regions?: { key: string }[];

    /** Thành phố (có thể kèm bán kính và đơn vị) */
    cities?: {
      key: string;
      radius?: number;
      distance_unit?: 'mile' | 'kilometer';
    }[];

    /** Loại vị trí: ở nhà, mới ghé gần đây, đang du lịch */
    location_types?: ('home' | 'recent' | 'travel_in')[];
  };

  /** Ngôn ngữ (locale ID) */
  locales?: number[];

  /** Nền tảng hiển thị (Facebook, IG, Audience Network, Messenger) */
  publisher_platforms?: string[];

  /** Vị trí hiển thị cụ thể trong Facebook */
  facebook_positions?: string[];

  /** Vị trí hiển thị trong Instagram */
  instagram_positions?: string[];

  /** Thiết bị (mobile/desktop) */
  device_platforms?: string[];

  /** Nhắm theo sở thích */
  interests?: { id: string; name: string }[];

  /** Nhắm theo hành vi */
  behaviors?: { id: string; name: string }[];

  /** Cho phép mở rộng thêm targeting khác */
  [key: string]: unknown;
}
