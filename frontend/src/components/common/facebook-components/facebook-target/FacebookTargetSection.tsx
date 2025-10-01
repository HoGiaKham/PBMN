"use client"

import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { FacebookAdset } from "@/features/facebook/types"
import { FacebookGenderRadios } from "../facebook-gender/FacebookGenderRadios"
import { geoToLocations, locationsToGeo } from "@/lib/server/mapFacebookGeoLocation"

type Props = {
  adset: FacebookAdset
  patchAdset: (p: Partial<FacebookAdset>) => void
}

export default function FacebookTargetingSection({ adset, patchAdset }: Props) {
  const includedLocations = geoToLocations(adset.targeting?.geo_locations)
  const excludedLocations = geoToLocations(adset.targeting?.excluded_geo_locations)

  return (
    <div className="border border-line rounded-df">
      <h5 className="text-[0.9rem] font-bold py-3 px-4 border-b border-line bg-slate-50 rounded-t-df">
        Đối tượng
      </h5>
      <div className="p-4">
        {/* Tuổi */}
        <div className="grid gap-2 md:grid-cols-[20%_20%_50%] mb-4">
          <QuantityInputVi
            label="Tuổi từ"
            value={adset.targeting?.age_min ?? null}
            onChange={(v) =>
              patchAdset({
                targeting: {
                  ...(adset.targeting ?? {}),
                  age_min: v ?? undefined,
                },
              })
            }
            min={18}
            step={1}
          />
          <QuantityInputVi
            label="đến"
            value={adset.targeting?.age_max ?? null}
            onChange={(v) =>
              patchAdset({
                targeting: {
                  ...(adset.targeting ?? {}),
                  age_max: v ?? undefined,
                },
              })
            }
            min={18}
            max={65}
            step={1}
          />
        </div>

        {/* Giới tính */}
        <div className="w-full mb-4">
          <FacebookGenderRadios
            value={{ genders: adset.targeting?.genders }}
            onChange={(v) =>
              patchAdset({
                targeting: {
                  ...(adset.targeting ?? {}),
                  genders: v.genders ?? undefined,
                },
              })
            }
          />
        </div>

        {/* Khu vực */}
        <FacebookGeoLocationComponent
          includedLocations={includedLocations}
          excludedLocations={excludedLocations}
          onChangeLocations={({ include, exclude }) => {
            patchAdset({
              targeting: {
                ...(adset.targeting ?? {}),
                geo_locations: locationsToGeo(include),
                excluded_geo_locations: locationsToGeo(exclude),
              },
            })
          }}
        />
      </div>
    </div>
  )
}
