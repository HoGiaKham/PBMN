import {
  AudienceNetworkPosition,
  DevicePlatform,
  FacebookPosition,
  Gender,
  InstagramPosition,
  PublisherPlatform,
} from "./enums/facebook-targeting.enum";
import { FacebookGeoLocation } from "./facebook-geo-location.type";

/**
 * Targeting - Nhắm mục tiêu quảng cáo
 * Bao gồm độ tuổi, giới tính, vị trí địa lý, sở thích, hành vi...
 */
export interface FacebookTargeting {
  /** Tuổi tối thiểu */
  age_min?: number;

  /** Tuổi tối đa */
  age_max?: number;

  /** Giới tính (1=male, 2=female) */
  genders?: Gender[];

  /** Thông tin bao gồm vị trí địa lý */
  geo_locations?: FacebookGeoLocation;

  /** Thông tin loại trừ vị trí địa lý */
  excluded_geo_locations?: FacebookGeoLocation;

  /** Ngôn ngữ (locale ID) */
  locales?: number[];

  /** Nền tảng hiển thị (Facebook, IG, Audience Network, Messenger) */
  publisher_platforms?: PublisherPlatform[];

  /** Vị trí hiển thị cụ thể trong Facebook */
  facebook_positions?: FacebookPosition[];

  /** Vị trí hiển thị trong Instagram */
  instagram_positions?: InstagramPosition[];

  /** Vị trí hiển thị trong Audience Network */
  audience_network_positions?: AudienceNetworkPosition[];

  /** Thiết bị (mobile/desktop) */
  device_platforms?: DevicePlatform[];

  /** Nhắm theo sở thích */
  interests?: { id: string; name: string }[];

  /** Nhắm theo hành vi */
  behaviors?: { id: string; name: string }[];

  /** Cho phép mở rộng thêm targeting khác */
  [key: string]: unknown;
}
