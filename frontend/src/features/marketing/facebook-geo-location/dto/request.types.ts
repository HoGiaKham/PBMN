export interface SearchFacebookLocationDto {
  internalAccountId: string
  query: string
  location_types: ("city" | "region" | "country" | "zip")[]
  country_code: string
  limit?: number
}
