import {
  DistanceUnit,
  FacebookLocationType,
} from "@/features/facebook/types"
import type {
  FacebookGeoLocation,
  FacebookLocation,
} from "@/features/facebook/types"

export function geoToLocations(geo?: FacebookGeoLocation): FacebookLocation[] {
  if (!geo) return []
  return [
    ...(geo.countries ?? []).map((c) => ({
      key: c,
      type: FacebookLocationType.COUNTRY,
      country_code: c,
      name: c,
    })),
    ...(geo.regions ?? []).map((r) => ({
      key: r.key,
      type: FacebookLocationType.REGION,
      name: r.name ?? r.key,
      country_code: r.country,
    })),
    ...(geo.cities ?? []).map((c) => ({
      key: c.key,
      type: FacebookLocationType.CITY,
      name: c.name ?? c.key,
      country_code: c.country,
    })),
  ]
}

// Convert từ FacebookLocation[] (UI) → FacebookGeoLocation (API)
export function locationsToGeo(locations: FacebookLocation[]): FacebookGeoLocation {
  return {
    countries: locations
      .filter((i) => i.type === FacebookLocationType.COUNTRY)
      .map((i) => i.country_code!),
    regions: locations
      .filter((i) => i.type === FacebookLocationType.REGION)
      .map((i) => ({
        key: i.key,
        name: i.name,
        country: i.country_code,
      })),
    cities: locations
      .filter((i) => i.type === FacebookLocationType.CITY)
      .map((i) => ({
        key: i.key,
        name: i.name,
        country: i.country_code,
        radius: 80,
        distance_unit: DistanceUnit.KILOMETER,
      })),
  }
}
