import type { FacebookLocation, FacebookResponse } from "@/features/facebook/types"
import { buildQueryParams, httpRequest } from "@/lib/server"
import type { SearchFacebookLocationDto } from "../dto"

/**
 * Search location (city/region/country/zip) qua Facebook Graph API.
 * GET /facebook/geo-locations/search
 */
export async function searchFacebookLocations(
  params: Partial<SearchFacebookLocationDto>,
): Promise<FacebookResponse<FacebookLocation>> {
  const query = buildQueryParams(params)
  return httpRequest("/facebook/geo-locations/search", {
    method: "GET",
    query,
  })
}
