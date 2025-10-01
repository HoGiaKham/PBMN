"use client"

import { BASE_LABEL_CLASS, Option } from "@/components/common/form"
import AdvancedSelectDropdown from "@/components/common/form/dropdown/AdvancedSelectDropdown"
import SearchInput from "@/components/common/form/SearchInput"
import { FacebookLocation, FacebookLocationType } from "@/features/facebook/types"
import { SearchFacebookLocationDto } from "@/features/marketing/facebook-geo-location/dto"
import { searchFacebookLocations } from "@/features/marketing/facebook-geo-location/services/facebook-geo-location.service"
import clsx from "clsx"
import { useRef, useState } from "react"
import FacebookGeoLocationList from "./FacebookGeoLocationList"
import GeoLocationResultList from "./FacebookLocationResultList"

const locationTypeOptions: Option<"all" | FacebookLocationType>[] = [
  { value: "all", label: "Tất cả" },
  { value: FacebookLocationType.CITY, label: "Thành phố" },
  { value: FacebookLocationType.REGION, label: "Vùng/miền" },
  { value: FacebookLocationType.COUNTRY, label: "Quốc gia" },
  { value: FacebookLocationType.ZIP, label: "Zip" },
]

type Props = {
  includedLocations: FacebookLocation[]
  excludedLocations: FacebookLocation[]
  onChangeLocations: (update: { include: FacebookLocation[]; exclude: FacebookLocation[] }) => void
  containerClassName?: string
}

export default function FacebookGeoLocationComponent({
  includedLocations,
  excludedLocations,
  onChangeLocations,
  containerClassName,
}: Props) {
  const [results, setResults] = useState<FacebookLocation[]>([])
  const [locationType, setLocationType] = useState<"all" | FacebookLocationType>(
    FacebookLocationType.REGION,
  )
  const [showResults, setShowResults] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  /** Search API */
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

  /** Helpers */
  const removeByKey = <T extends { key: string }>(arr: T[], key: string) =>
    arr.filter((x) => x.key !== key)

  /** Actions */
  const handleInclude = (loc: FacebookLocation) => {
    const include = includedLocations.some((x) => x.key === loc.key && x.type === loc.type)
      ? includedLocations
      : [...includedLocations, loc]
    const exclude = removeByKey(excludedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  const handleExclude = (loc: FacebookLocation) => {
    const exclude = excludedLocations.some((x) => x.key === loc.key && x.type === loc.type)
      ? excludedLocations
      : [...excludedLocations, loc]
    const include = removeByKey(includedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  const handleRemove = (loc: FacebookLocation) => {
    const include = removeByKey(includedLocations, loc.key)
    const exclude = removeByKey(excludedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  return (
    <div className={containerClassName} ref={containerRef}>
      <p className={clsx(BASE_LABEL_CLASS, "mb-2")}>Địa điểm</p>

      {/* Danh sách geo đã chọn */}
      <FacebookGeoLocationList
        include={includedLocations}
        exclude={excludedLocations}
        onInclude={handleInclude}
        onExclude={handleExclude}
        onRemove={handleRemove}
      />

      <div className="mt-2 relative">
        <div className="flex items-center gap-2">
          <AdvancedSelectDropdown<"all" | FacebookLocationType>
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
                  handleInclude(item)
                  setShowResults(false)
                }}
                onExclude={(item) => {
                  handleExclude(item)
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
