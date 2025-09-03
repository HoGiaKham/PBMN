export class SearchFacebookLocationDto {
  internalAccountId!: number;
  query!: string;
  location_types!: ("city" | "region" | "country" | "zip")[];
  country_code!: string;
  limit?: number;
}
