"use client"

import { BASE_LABEL_CLASS, Option } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import {
  DistanceUnit,
  FacebookAdset,
  FacebookCity,
  FacebookGeoLocation,
  FacebookLocation,
  FacebookRegion,
  LocationType,
} from "@/features/facebook/types"
import { SearchFacebookLocationDto } from "@/features/marketing/facebook-geo-location/dto"
import { searchFacebookLocations } from "@/features/marketing/facebook-geo-location/services/facebook-geo-location.service"
import clsx from "clsx"
import { useEffect, useRef, useState } from "react"
import FacebookGeoLocationList from "./FacebookGeoLocationList"
import GeoLocationResultList from "./FacebookLocationResultList"

const locationTypeOptions: Option<string>[] = [
  { value: "all", label: "Tất cả" },
  { value: "city", label: "Thành phố" },
  { value: "region", label: "Vùng/miền" },
  { value: "country", label: "Quốc gia" },
  { value: "zip", label: "Zip" },
]

type Props = {
  adset: FacebookAdset
  onChangeAdset: (update: Partial<FacebookAdset>) => void
  containerClassName?: string
}

export default function FacebookGeoLocationComponent({
  adset,
  onChangeAdset,
  containerClassName,
}: Props) {
  const [results, setResults] = useState<FacebookLocation[]>([])
  const [locationType, setLocationType] = useState<string>("city")
  const [includedLocations, setIncludedLocations] = useState<FacebookLocation[]>([
    {
      country_code: "VN",
      country_name: "Việt Nam",
      key: "VN",
      name: "Việt Nam",
      supports_city: true,
      supports_region: true,
      type: "country",
    },
  ])
  const [excludedLocations, setExcludedLocations] = useState<FacebookLocation[]>([])
  const [showResults, setShowResults] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {}, [adset])

  async function handleSearch(query: string) {
    if (!query) {
      setResults([])
      return
    }
    try {
      const res = await searchFacebookLocations({
        query,
        location_types:
          locationType === "all" ? ["city", "region", "country", "zip"] : [locationType],
        country_code: "VN",
      } as Partial<SearchFacebookLocationDto>)
      setResults(res.data)
      setShowResults(true)
    } catch (err) {
      console.error("Search error", err)
    }
  }

  return (
    <div className={containerClassName} ref={containerRef}>
      <p className={clsx(BASE_LABEL_CLASS, "mb-2")}>Địa điểm</p>

      {/* Danh sách geo đã chọn */}
      <FacebookGeoLocationList
        include={includedLocations}
        exclude={excludedLocations}
        onInclude={(loc) => {
          toggleGeoLocation(adset, onChangeAdset, loc, "include")
          setIncludedLocations((prev) =>
            prev.some((x) => x.key === loc.key) ? prev : [...prev, loc],
          )
          setExcludedLocations((prev) => prev.filter((x) => x.key !== loc.key))
        }}
        onExclude={(loc) => {
          toggleGeoLocation(adset, onChangeAdset, loc, "exclude")
          setExcludedLocations((prev) =>
            prev.some((x) => x.key === loc.key) ? prev : [...prev, loc],
          )
          setIncludedLocations((prev) => prev.filter((x) => x.key !== loc.key))
        }}
        onRemove={(loc) => {
          setIncludedLocations((prev) => prev.filter((x) => x.key !== loc.key))
          setExcludedLocations((prev) => prev.filter((x) => x.key !== loc.key))
        }}
      />

      <div className="mt-2 relative">
        <div className="flex items-center gap-2">
          <AdvancedSelectDropdown<string>
            options={locationTypeOptions}
            value={locationType}
            onChange={(val) => setLocationType(val)}
            closeAfterSelect
            className="!w-[150px]"
          />

          <div className="flex-1 relative">
            <SearchInput
              placeholder="Tìm kiếm thành phố, vùng, quốc gia..."
              onSubmit={handleSearch}
              className="w-full"
              onFocus={() => setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 50)}
            />
            {showResults && (
              <GeoLocationResultList
                results={results}
                onInclude={(item) => {
                  toggleGeoLocation(adset, onChangeAdset, item, "include")
                  setIncludedLocations((prev) =>
                    prev.some((x) => x.key === item.key && x.type === item.type)
                      ? prev
                      : [...prev, item],
                  )
                  setExcludedLocations((prev) => prev.filter((x) => x.key !== item.key))
                  setShowResults(false)
                }}
                onExclude={(item) => {
                  toggleGeoLocation(adset, onChangeAdset, item, "exclude")
                  setExcludedLocations((prev) =>
                    prev.some((x) => x.key === item.key && x.type === item.type)
                      ? prev
                      : [...prev, item],
                  )
                  setIncludedLocations((prev) => prev.filter((x) => x.key !== item.key))
                  setShowResults(false)
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function normalizeGeo(input?: FacebookGeoLocation): {
  countries: string[]
  regions: FacebookRegion[]
  cities: FacebookCity[]
  location_types?: LocationType
} {
  return {
    countries: [...(input?.countries ?? [])],
    regions: [...(input?.regions ?? [])],
    cities: [...(input?.cities ?? [])],
    location_types: input?.location_types,
  }
}

function toggleGeoLocation(
  adset: FacebookAdset,
  onChangeAdset: (update: Partial<FacebookAdset>) => void,
  item: FacebookLocation,
  mode: "include" | "exclude",
) {
  const geo = normalizeGeo(adset.targeting?.geo_locations)
  const excluded = normalizeGeo(adset.targeting?.excluded_geo_locations)

  const removeByKey = <T extends { key: string }>(arr: T[], key: string) =>
    arr.filter((x) => x.key !== key)

  if (mode === "include") {
    if (item.type === "country" && item.country_code) {
      excluded.countries = excluded.countries.filter((c) => c !== item.country_code)
      if (!geo.countries.includes(item.country_code)) {
        geo.countries.push(item.country_code)
      }
    }
    if (item.type === "region") {
      excluded.regions = removeByKey(excluded.regions, item.key)
      if (!geo.regions.some((r) => r.key === item.key)) {
        geo.regions.push({ key: item.key })
      }
    }
    if (item.type === "city") {
      excluded.cities = removeByKey(excluded.cities, item.key)
      if (!geo.cities.some((c) => c.key === item.key)) {
        geo.cities.push({
          key: item.key,
          radius: 80,
          distance_unit: DistanceUnit.KILOMETER,
        })
      }
    }
  }

  if (mode === "exclude") {
    if (item.type === "country" && item.country_code) {
      geo.countries = geo.countries.filter((c) => c !== item.country_code)
      if (!excluded.countries.includes(item.country_code)) {
        excluded.countries.push(item.country_code)
      }
    }
    if (item.type === "region") {
      geo.regions = removeByKey(geo.regions, item.key)
      if (!excluded.regions.some((r) => r.key === item.key)) {
        excluded.regions.push({ key: item.key })
      }
    }
    if (item.type === "city") {
      geo.cities = removeByKey(geo.cities, item.key)
      if (!excluded.cities.some((c) => c.key === item.key)) {
        excluded.cities.push({
          key: item.key,
          radius: 80,
          distance_unit: DistanceUnit.KILOMETER,
        })
      }
    }
  }

  onChangeAdset({
    targeting: {
      ...(adset.targeting ?? {}),
      geo_locations: geo,
      excluded_geo_locations: excluded,
    },
  })
}
