"use client"

import { BASE_LABEL_CLASS } from "@/components/common/form"
import type { Option } from "@/components/common/form"
import SearchInput from "@/components/common/form/SearchInput"
import type { FacebookLocation } from "@/features/facebook/types"
import { FacebookLocationType } from "@/features/facebook/types"
import type { SearchFacebookLocationDto } from "@/features/marketing/facebook-geo-location/dto"
import { searchFacebookLocations } from "@/features/marketing/facebook-geo-location/services/facebook-geo-location.service"
import clsx from "clsx"
import { useRef, useState } from "react"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import FacebookGeoLocationList from "./FacebookGeoLocationList"
import GeoLocationResultList from "./FacebookLocationResultList"

const locationTypeOptions: Option<FacebookLocationType>[] = [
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
  disabled?: boolean // ✅ thêm prop disabled
}

export default function FacebookGeoLocationComponent({
  includedLocations,
  excludedLocations,
  onChangeLocations,
  containerClassName,
  disabled = false,
}: Props) {
  const [results, setResults] = useState<FacebookLocation[]>([])
  const [locationType, setLocationType] = useState<FacebookLocationType | null>(
    FacebookLocationType.REGION,
  )
  const [showResults, setShowResults] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  /** Search API */
  async function handleSearch(query: string) {
    if (disabled) return // ✅ không search khi disabled

    if (!query) {
      setResults([])
      return
    }
    try {
      const res = await searchFacebookLocations({
        query,
        location_types: !locationType ? ["city", "region", "country", "zip"] : [locationType],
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
    if (disabled) return // ✅ chặn action
    const include = includedLocations.some((x) => x.key === loc.key && x.type === loc.type)
      ? includedLocations
      : [...includedLocations, loc]
    const exclude = removeByKey(excludedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  const handleExclude = (loc: FacebookLocation) => {
    if (disabled) return
    const exclude = excludedLocations.some((x) => x.key === loc.key && x.type === loc.type)
      ? excludedLocations
      : [...excludedLocations, loc]
    const include = removeByKey(includedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  const handleRemove = (loc: FacebookLocation) => {
    if (disabled) return
    const include = removeByKey(includedLocations, loc.key)
    const exclude = removeByKey(excludedLocations, loc.key)
    onChangeLocations({ include, exclude })
  }

  return (
    <div
      className={clsx(containerClassName, "relative", disabled && "opacity-60 pointer-events-none")}
      ref={containerRef}
    >
      {disabled && <div className="absolute inset-0 z-10 bg-white/40 rounded-df"></div>}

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
          <DefaultSelectDropdown
            options={locationTypeOptions}
            value={locationType}
            getValue={(opt) => opt.value}
            getLabel={(opt) => String(opt.label)}
            onChange={(val) => setLocationType(val.value ?? null)}
            closeAfterSelect
            className="!w-[150px]"
            disabled={disabled} // ✅ disable dropdown
          />

          <div className="flex-1 relative">
            <SearchInput
              placeholder="Tìm kiếm thành phố, vùng, quốc gia..."
              onSubmit={handleSearch}
              className="w-full"
              onFocus={() => !disabled && setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 50)}
              disabled={disabled} // ✅ disable search input
            />
            {showResults && !disabled && (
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
