import { DistanceUnit, LocationType } from "./enums";

export interface FacebookCity {
  key: string;
  radius?: number;
  distance_unit?: DistanceUnit;
}

export interface FacebookRegion {
  key: string;
}

export interface FacebookGeoLocation {
  /** Quốc gia */
  countries?: string[];

  /** Vùng */
  regions?: FacebookRegion[];

  /** Thành phố */
  cities?: FacebookCity[];

  /** Loại vị trí: ở nhà, mới ghé gần đây, đang du lịch */
  location_types?: LocationType;
}
