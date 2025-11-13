export class SearchFacebookLocationDto {
  internalAccountId!: string;
  query!: string;
  location_types!: ("city" | "region" | "country" | "zip")[] | string;
  country_code?: string;
  limit?: number;
}
