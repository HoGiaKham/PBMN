// "use client"

// import { BASE_LABEL_CLASS, Option } from "@/components/common/form"
// import AdvancedSelectDropdown from "@/components/common/form/AdvancedSelectDropdown"
// import SearchInput from "@/components/common/form/SearchInput"
// import {
//   DistanceUnit,
//   FacebookCity,
//   FacebookGeoLocation,
//   FacebookLocation,
//   FacebookRegion,
//   LocationType,
// } from "@/features/facebook/types"
// import { SearchFacebookLocationDto } from "@/features/marketing/facebook-geo-location/dto"
// import { searchFacebookLocations } from "@/features/marketing/facebook-geo-location/services/facebook-geo-location.service"
// import clsx from "clsx"
// import { useRef, useState } from "react"
// import FacebookGeoLocationList from "./FacebookGeoLocationList"
// import GeoLocationResultList from "./FacebookLocationResultList"

// const locationTypeOptions: Option<string>[] = [
//   { value: "all", label: "Tất cả" },
//   { value: "city", label: "Thành phố" },
//   { value: "region", label: "Vùng/miền" },
//   { value: "country", label: "Quốc gia" },
//   { value: "zip", label: "Zip" },
// ]

// type Props = {
//   value: {
//     geo_locations?: FacebookGeoLocation
//     excluded_geo_locations?: FacebookGeoLocation
//   }
//   onChange: (next: {
//     geo_locations: FacebookGeoLocation
//     excluded_geo_locations: FacebookGeoLocation
//   }) => void
// }

// export default function FacebookGeoLocationPicker({ value, onChange }: Props) {
//   const [results, setResults] = useState<FacebookLocation[]>([])
//   const [locationType, setLocationType] = useState<string>("city")
//   const [showResults, setShowResults] = useState(false)
//   const containerRef = useRef<HTMLDivElement>(null)

//   const included = normalizeGeo(value.geo_locations)
//   const excluded = normalizeGeo(value.excluded_geo_locations)

//   async function handleSearch(query: string) {
//     if (!query) {
//       setResults([])
//       return
//     }
//     try {
//       const res = await searchFacebookLocations({
//         query,
//         location_types:
//           locationType === "all" ? ["city", "region", "country", "zip"] : [locationType],
//         country_code: "VN",
//       } as Partial<SearchFacebookLocationDto>)
//       setResults(res.data)
//       setShowResults(true)
//     } catch (err) {
//       console.error("Search error", err)
//     }
//   }

//   const update = (geo: FacebookGeoLocation, excl: FacebookGeoLocation) => {
//     onChange({
//       geo_locations: geo,
//       excluded_geo_locations: excl,
//     })
//   }

//   const handleInclude = (item: FacebookLocation) => {
//     const { geo, excluded } = toggleGeo(included, excluded, item, "include")
//     update(geo, excluded)
//     setShowResults(false)
//   }

//   const handleExclude = (item: FacebookLocation) => {
//     const { geo, excluded } = toggleGeo(included, excluded, item, "exclude")
//     update(geo, excluded)
//     setShowResults(false)
//   }

//   return (
//     <div className="w-2/3" ref={containerRef}>
//       <p className={clsx(BASE_LABEL_CLASS, "mb-2")}>Địa điểm</p>

//       {/* Danh sách geo đã chọn */}
//       <FacebookGeoLocationList
//         include={included}
//         exclude={excluded}
//         onInclude={handleInclude}
//         onExclude={handleExclude}
//         onRemove={(loc) => {
//           const { geo, excluded } = removeGeo(included, excluded, loc)
//           update(geo, excluded)
//         }}
//       />

//       <div className="mt-2 relative">
//         <div className="flex items-center gap-2">
//           <AdvancedSelectDropdown<string>
//             options={locationTypeOptions}
//             value={locationType}
//             onChange={(val) => setLocationType(val)}
//             closeAfterSelect
//             className="!w-[150px]"
//           />

//           <div className="flex-1 relative">
//             <SearchInput
//               placeholder="Tìm kiếm thành phố, vùng, quốc gia..."
//               onSubmit={handleSearch}
//               className="w-full"
//               onFocus={() => setShowResults(true)}
//               onBlur={() => setTimeout(() => setShowResults(false), 50)}
//             />
//             {showResults && (
//               <GeoLocationResultList
//                 results={results}
//                 onInclude={handleInclude}
//                 onExclude={handleExclude}
//               />
//             )}
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }

// // luôn đảm bảo các field là array (fallback [])
// function safeCountries(geo?: FacebookGeoLocation): string[] {
//   return Array.isArray(geo?.countries) ? geo!.countries : []
// }

// function safeRegions(geo?: FacebookGeoLocation): FacebookRegion[] {
//   return Array.isArray(geo?.regions) ? geo!.regions : []
// }

// function safeCities(geo?: FacebookGeoLocation): FacebookCity[] {
//   return Array.isArray(geo?.cities) ? geo!.cities : []
// }

// export function normalizeGeo(input?: FacebookGeoLocation): FacebookGeoLocation {
//   return {
//     countries: safeCountries(input),
//     regions: safeRegions(input),
//     cities: safeCities(input),
//     location_types: input?.location_types,
//   }
// }

// function toggleGeo(
//   geo: FacebookGeoLocation,
//   excluded: FacebookGeoLocation,
//   item: FacebookLocation,
//   mode: "include" | "exclude",
// ) {
//   const removeByKey = <T extends { key: string }>(arr: T[], key: string) =>
//     arr.filter((x) => x.key !== key)

//   const newGeo = normalizeGeo(geo)
//   const newExcluded = normalizeGeo(excluded)

//   if (mode === "include") {
//     if (item.type === "country" && item.country_code) {
//       newExcluded.countries = newExcluded.countries.filter((c) => c !== item.country_code)
//       if (!newGeo.countries.includes(item.country_code)) {
//         newGeo.countries.push(item.country_code)
//       }
//     }
//     if (item.type === "region") {
//       newExcluded.regions = removeByKey(newExcluded.regions, item.key)
//       if (!newGeo.regions.some((r) => r.key === item.key)) {
//         newGeo.regions.push({ key: item.key })
//       }
//     }
//     if (item.type === "city") {
//       newExcluded.cities = removeByKey(newExcluded.cities, item.key)
//       if (!newGeo.cities.some((c) => c.key === item.key)) {
//         newGeo.cities.push({
//           key: item.key,
//           radius: 80,
//           distance_unit: DistanceUnit.KILOMETER,
//         })
//       }
//     }
//   }

//   if (mode === "exclude") {
//     if (item.type === "country" && item.country_code) {
//       newGeo.countries = newGeo.countries.filter((c) => c !== item.country_code)
//       if (!newExcluded.countries.includes(item.country_code)) {
//         newExcluded.countries.push(item.country_code)
//       }
//     }
//     if (item.type === "region") {
//       newGeo.regions = removeByKey(newGeo.regions, item.key)
//       if (!newExcluded.regions.some((r) => r.key === item.key)) {
//         newExcluded.regions.push({ key: item.key })
//       }
//     }
//     if (item.type === "city") {
//       newGeo.cities = removeByKey(newGeo.cities, item.key)
//       if (!newExcluded.cities.some((c) => c.key === item.key)) {
//         newExcluded.cities.push({
//           key: item.key,
//           radius: 80,
//           distance_unit: DistanceUnit.KILOMETER,
//         })
//       }
//     }
//   }

//   return { geo: newGeo, excluded: newExcluded }
// }

// function removeGeo(
//   geo: FacebookGeoLocation,
//   excluded: FacebookGeoLocation,
//   item: FacebookLocation,
// ) {
//   const removeByKey = <T extends { key: string }>(arr: T[], key: string) =>
//     arr.filter((x) => x.key !== key)

//   const newGeo = normalizeGeo(geo)
//   const newExcluded = normalizeGeo(excluded)

//   if (item.type === "country" && item.country_code) {
//     newGeo.countries = newGeo.countries?.filter((c) => c !== item.country_code)
//     newExcluded.countries = newExcluded.countries?.filter((c) => c !== item.country_code)
//   }
//   if (item.type === "region") {
//     newGeo.regions = removeByKey(newGeo.regions || [], item.key)
//     newExcluded.regions = removeByKey(newExcluded.regions || [], item.key)
//   }
//   if (item.type === "city") {
//     newGeo.cities = removeByKey(newGeo.cities || [], item.key)
//     newExcluded.cities = removeByKey(newExcluded.cities || [], item.key)
//   }

//   return { geo: newGeo, excluded: newExcluded }
// }
