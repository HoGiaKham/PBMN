"use client"

import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { FacebookGenderRadios } from "../facebook-gender/FacebookGenderRadios"
import { geoToLocations, locationsToGeo } from "@/lib/server/mapFacebookGeoLocation"
import type { FacebookGeoLocation } from "@/features/facebook/types"

type Props = {
  ageMin?: number
  ageMax?: number
  genders?: number[] | null
  geoLocations?: FacebookGeoLocation | null
  excludedGeoLocations?: FacebookGeoLocation | null

  onChange: (
    v: Partial<{
      age_min: number | undefined
      age_max: number | undefined
      genders: number[] | undefined
      geo_locations: FacebookGeoLocation | undefined
      excluded_geo_locations: FacebookGeoLocation | undefined
    }>,
  ) => void

  disabled?: boolean
}

export default function FacebookTargetingSection({
  ageMin,
  ageMax,
  genders,
  geoLocations,
  excludedGeoLocations,
  onChange,
  disabled = false,
}: Props) {
  const includedLocations = geoToLocations(geoLocations ?? undefined)
  const excludedLocations = geoToLocations(excludedGeoLocations ?? undefined)

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] font-bold py-2 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Đối tượng
      </h5>
      <div className="p-4">
        {/* Tuổi */}
        <div className="grid gap-2 md:grid-cols-[20%_20%_50%] mb-4">
          <QuantityInputVi
            label="Tuổi từ"
            value={ageMin ?? null}
            onChange={(v) => onChange({ age_min: v ?? undefined })}
            min={18}
            step={1}
            disabled={disabled}
          />
          <QuantityInputVi
            label="đến"
            value={ageMax ?? null}
            onChange={(v) => onChange({ age_max: v ?? undefined })}
            min={18}
            max={65}
            step={1}
            disabled={disabled}
          />
        </div>

        {/* Giới tính */}
        <div className="w-full mb-4">
          <FacebookGenderRadios
            value={{ genders: genders ?? undefined }}
            onChange={(next) => onChange({ genders: next.genders ?? undefined })}
            disabled={disabled}
          />
        </div>

        {/* Khu vực */}
        <FacebookGeoLocationComponent
          includedLocations={includedLocations}
          excludedLocations={excludedLocations}
          onChangeLocations={({ include, exclude }) => {
            onChange({
              geo_locations: locationsToGeo(include),
              excluded_geo_locations: locationsToGeo(exclude),
            })
          }}
          disabled={disabled}
        />
      </div>
    </div>
  )
}
