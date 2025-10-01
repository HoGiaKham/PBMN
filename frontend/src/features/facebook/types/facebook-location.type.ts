// Định nghĩa enum
export enum FacebookLocationType {
  CITY = "city",
  REGION = "region",
  COUNTRY = "country",
  ZIP = "zip",
  SUBCITY = "subcity",
  NEIGHBORHOOD = "neighborhood",
}

// Interface dùng enum thay cho string union
export interface FacebookLocation {
  key: string
  name: string
  type: FacebookLocationType
  country_code?: string
  country_name?: string
  region?: string
  region_id?: string
  supports_city?: boolean
  supports_region?: boolean
}
