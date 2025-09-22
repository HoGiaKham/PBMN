export class SearchFacebookLocationDto {
  internalAccountId!: number;
  query!: string;
  location_types!: ("city" | "region" | "country" | "zip")[] | string;
  country_code?: string;
  limit?: number;
}
