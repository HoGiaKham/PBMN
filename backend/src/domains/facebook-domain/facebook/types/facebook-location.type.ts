export interface FacebookLocation {
  key: string;
  name: string;
  type: "city" | "region" | "country" | "zip" | "subcity" | "neighborhood";
  country_code: string;
  country_name?: string;
  region?: string;
  region_id?: string;
  supports_city?: boolean;
  supports_region?: boolean;
}
