"use client"

import FacebookGeoLocationComponent from "@/components/common/facebook-components/facebook-geo-location"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import {
  DistanceUnit,
  FacebookAdset,
  FacebookLocation,
  FacebookLocationType,
} from "@/features/facebook/types"
import { FacebookGenderRadios } from "../facebook-gender/FacebookGenderRadios"

type Props = {
  adset: FacebookAdset
  patchAdset: (p: Partial<FacebookAdset>) => void
}

export default function FacebookTargetingSection({ adset, patchAdset }: Props) {
  // ===== Convert adset.targeting thành danh sách location để truyền xuống component con =====
  const includedLocations: FacebookLocation[] = [
    ...(adset.targeting?.geo_locations?.countries ?? []).map((c) => ({
      key: c,
      type: FacebookLocationType.COUNTRY,
      country_code: c,
      name: c,
    })),
    ...(adset.targeting?.geo_locations?.regions ?? []).map((r) => ({
      key: r.key,
      type: FacebookLocationType.REGION,
      name: r.name ?? r.key,
    })),
    ...(adset.targeting?.geo_locations?.cities ?? []).map((c) => ({
      key: c.key,
      type: FacebookLocationType.CITY,
      name: c.name ?? c.key,
    })),
  ]

  const excludedLocations: FacebookLocation[] = [
    ...(adset.targeting?.excluded_geo_locations?.countries ?? []).map((c) => ({
      key: c,
      type: FacebookLocationType.COUNTRY,
      country_code: c,
      name: c,
    })),
    ...(adset.targeting?.excluded_geo_locations?.regions ?? []).map((r) => ({
      key: r.key,
      type: FacebookLocationType.REGION,
      name: r.name ?? r.key,
    })),
    ...(adset.targeting?.excluded_geo_locations?.cities ?? []).map((c) => ({
      key: c.key,
      type: FacebookLocationType.CITY,
      name: c.name ?? c.key,
    })),
  ]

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
            console.log(include, exclude)

            patchAdset({
              targeting: {
                ...(adset.targeting ?? {}),
                geo_locations: {
                  countries: include
                    .filter((i) => i.type === FacebookLocationType.COUNTRY)
                    .map((i) => i.country_code!),
                  regions: include
                    .filter((i) => i.type === FacebookLocationType.REGION)
                    .map((i) => ({
                      key: i.key,
                      name: i.name,
                      country: i.country_code,
                    })),
                  cities: include
                    .filter((i) => i.type === FacebookLocationType.CITY)
                    .map((i) => ({
                      key: i.key,
                      name: i.name,
                      country: i.country_code,
                      radius: 80,
                      distance_unit: DistanceUnit.KILOMETER,
                    })),
                },
                excluded_geo_locations: {
                  countries: exclude
                    .filter((i) => i.type === FacebookLocationType.COUNTRY)
                    .map((i) => i.country_code!),
                  regions: exclude
                    .filter((i) => i.type === FacebookLocationType.REGION)
                    .map((i) => ({
                      key: i.key,
                      name: i.name,
                      country: i.country_code,
                    })),
                  cities: exclude
                    .filter((i) => i.type === FacebookLocationType.CITY)
                    .map((i) => ({
                      key: i.key,
                      name: i.name,
                      country: i.country_code,
                      radius: 80,
                      distance_unit: DistanceUnit.KILOMETER,
                    })),
                },
              },
            })
          }}
        />
      </div>
    </div>
  )
}
